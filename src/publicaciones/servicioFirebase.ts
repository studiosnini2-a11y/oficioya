import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { z } from 'zod';
import { codigoDeError } from '../cuentas/errores.ts';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import { carpetaOficio, carpetaTrabajo } from '../fotos/rutas.ts';
import type { AlmacenFotos } from '../fotos/servicioFotos.ts';
import type { Filtro, FotoPorGuardar, Pagina, ServicioPublicaciones } from './tipos.ts';

const POR_PAGINA = 20;

const comunes = {
  nombre: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
  categoria: z.string(),
  comuna: z.string(),
  monto: z.number(),
  fotos: z.array(z.string()),
  motivoRevision: z.string().nullable().default(null),
  actualizadoEn: z.instanceof(Timestamp).transform((f) => f.toDate()),
};

const ESTADOS_REVISION = ['PENDING_REVIEW', 'OPEN', 'REJECTED', 'TAKEN_DOWN'] as const;

const documentoTrabajo = z.object({
  ...comunes,
  clientId: z.string(),
  status: z.enum([...ESTADOS_REVISION, 'DIRECT_OFFER', 'IN_PROGRESS', 'DISPUTED', 'COMPLETED', 'CANCELLED']),
  workerId: z.string().nullable().default(null),
  acuerdo: z
    .object({ monto: z.number(), fecha: z.instanceof(Timestamp).transform((f) => f.toDate()) })
    .nullable()
    .default(null),
  fecha: z
    .instanceof(Timestamp)
    .nullable()
    .transform((fecha) => fecha?.toDate() ?? null),
});

const documentoOficio = z.object({
  ...comunes,
  workerId: z.string(),
  status: z.enum(ESTADOS_REVISION),
  foto: z.string().nullable(),
});

type Coleccion = 'jobs' | 'services';

/** Con estas respuestas es seguro que el servidor no guardó nada. */
const RECHAZOS = new Set([
  'permission-denied',
  'functions/failed-precondition',
  'functions/invalid-argument',
  'functions/unauthenticated',
]);

export function crearServicioPublicaciones(
  { db, functions }: Pick<ServiciosFirebase, 'db' | 'functions'>,
  almacen: AlmacenFotos,
): ServicioPublicaciones {
  const cancelar = httpsCallable<{ trabajoId: string }, { ok: true }>(functions, 'cancelarTrabajo', {
    timeout: 20_000,
  });

  const contratar = httpsCallable<object, { chatId: string }>(functions, 'contratarDirecto', {
    timeout: 20_000,
  });

  const revisar = httpsCallable(functions, 'revisarPublicacion', { timeout: 20_000 });

  /** Más nuevos primero, de a una página. */
  async function pedirPagina<T>(
    coleccion: Coleccion,
    esquema: z.ZodType<T>,
    condiciones: QueryConstraint[],
    desde?: QueryDocumentSnapshot<DocumentData>,
  ): Promise<Pagina<T & { id: string }>> {
    const { docs } = await getDocsFromServer(
      query(
        collection(db, coleccion),
        ...condiciones,
        orderBy('creadoEn', 'desc'),
        ...(desde ? [startAfter(desde)] : []),
        limit(POR_PAGINA),
      ),
    );
    const ultimo = docs.at(-1);
    return {
      items: docs.map((documento) => ({ ...esquema.parse(documento.data()), id: documento.id })),
      siguiente:
        ultimo && docs.length === POR_PAGINA
          ? () => pedirPagina(coleccion, esquema, condiciones, ultimo)
          : null,
    };
  }

  /** null si no existe o si esta persona no puede verla, por ejemplo porque está en revisión. */
  async function leer<T>(coleccion: Coleccion, esquema: z.ZodType<T>, id: string) {
    const documento = await getDocFromServer(doc(db, coleccion, id)).catch((error: unknown) => {
      if (codigoDeError(error) === 'permission-denied') return null;
      throw error;
    });
    if (!documento) return null;
    return documento.exists() ? { ...esquema.parse(documento.data()), id } : null;
  }

  const condicionesDeFiltro = ({ categoria, comuna }: Filtro) => [
    ...(categoria ? [where('categoria', '==', categoria)] : []),
    ...(comuna ? [where('comuna', '==', comuna)] : []),
  ];

  /** Sube las fotos nuevas y deja solo IDs, en el mismo orden. */
  async function subirFotos(carpeta: string, fotos: FotoPorGuardar[]) {
    const nuevas: string[] = [];
    const deshacer = async () => {
      await Promise.allSettled(nuevas.map((id) => almacen.borrar(`${carpeta}/${id}`)));
    };
    const resultados = await Promise.allSettled(
      fotos.map(async (foto) => {
        if (typeof foto === 'string') return foto;
        const id = await almacen.subir(carpeta, foto);
        nuevas.push(id);
        return id;
      }),
    );
    const falla = resultados.find((resultado) => resultado.status === 'rejected');
    if (falla) {
      await deshacer();
      throw falla.reason;
    }
    const ids = resultados.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    return { ids, deshacer };
  }

  /**
   * Crea la publicación o, si ya existe, cambia sus datos. En ambos casos queda
   * en revisión: solo el servidor la hace pública. La transacción
   * falla sin internet en vez de quedar esperando.
   */
  async function guardar(
    coleccion: Coleccion,
    { uid, id, carpeta }: { uid: string; id: string; carpeta: string },
    datos: object,
    fotos: FotoPorGuardar[],
    alCrear: (perfil: DocumentData) => object,
  ) {
    const { ids, deshacer } = await subirFotos(carpeta, fotos);
    const ref = doc(db, coleccion, id);
    try {
      await runTransaction(db, async (transaccion) => {
        const [actual, perfil] = await Promise.all([
          transaccion.get(ref),
          transaccion.get(doc(db, 'users', uid)),
        ]);
        const cambios = {
          ...datos,
          fotos: ids,
          status: 'PENDING_REVIEW',
          actualizadoEn: serverTimestamp(),
        };
        if (actual.exists()) {
          transaccion.update(ref, cambios);
        } else {
          const autor = perfil.data();
          if (!autor) throw new Error('La cuenta no tiene perfil');
          transaccion.set(ref, {
            ...cambios,
            nombre: autor.nombre,
            creadoEn: serverTimestamp(),
            ...alCrear(autor),
          });
        }
      });
    } catch (error) {
      // Solo si es seguro que no se guardó. Ante una duda, por ejemplo un corte
      // de internet, borrar podría dejar una publicación sin sus fotos.
      if (RECHAZOS.has(codigoDeError(error))) await deshacer();
      throw error;
    }
  }

  return {
    nuevoId: () => doc(collection(db, 'jobs')).id,

    buscarTrabajos: (filtro) =>
      pedirPagina('jobs', documentoTrabajo, [
        where('status', '==', 'OPEN'),
        ...condicionesDeFiltro(filtro),
      ]),
    misTrabajos: (uid) => pedirPagina('jobs', documentoTrabajo, [where('clientId', '==', uid)]),
    leerTrabajo: (id) => leer('jobs', documentoTrabajo, id),
    guardarTrabajo: (uid, id, datos, fotos) =>
      guardar(
        'jobs',
        { uid, id, carpeta: carpetaTrabajo({ clientId: uid, id }) },
        datos,
        fotos,
        () => ({ clientId: uid }),
      ),
    async cancelarTrabajo(id) {
      await cancelar({ trabajoId: id });
    },
    async contratarDirecto(uid, trabajoId, oficioId, datos, fotos) {
      const { titulo, descripcion, comuna, monto, fecha } = datos;
      const { ids, deshacer } = await subirFotos(
        carpetaTrabajo({ clientId: uid, id: trabajoId }),
        fotos,
      );
      try {
        const { data } = await contratar({
          trabajoId,
          oficioId,
          titulo,
          descripcion,
          comuna,
          monto,
          fecha: fecha.getTime(),
          fotos: ids,
        });
        return data.chatId;
      } catch (error) {
        if (RECHAZOS.has(codigoDeError(error))) await deshacer();
        throw error;
      }
    },

    buscarOficios: (filtro) =>
      pedirPagina('services', documentoOficio, [
        where('status', '==', 'OPEN'),
        ...condicionesDeFiltro(filtro),
      ]),
    misOficios: (uid) => pedirPagina('services', documentoOficio, [where('workerId', '==', uid)]),
    leerOficio: (id) => leer('services', documentoOficio, id),
    guardarOficio: (uid, id, datos, fotos) =>
      guardar(
        'services',
        { uid, id, carpeta: carpetaOficio({ workerId: uid, id }) },
        datos,
        fotos,
        (perfil) => ({ workerId: uid, foto: perfil.foto ?? null }),
      ),
    borrarOficio: (id) =>
      runTransaction(db, async (transaccion) => {
        transaccion.delete(doc(db, 'services', id));
      }),

    trabajosPorEstado: (estado) =>
      pedirPagina('jobs', documentoTrabajo, [where('status', '==', estado)]),
    oficiosPorEstado: (estado) =>
      pedirPagina('services', documentoOficio, [where('status', '==', estado)]),
    async revisar(tipo, id, decision) {
      const { leida, ...datos } = { leida: undefined, ...decision };
      await revisar({ tipo, id, ...datos, ...(leida && { version: leida.getTime() }) });
    },
  };
}
