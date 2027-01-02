import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { z } from 'zod';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import type { Pagina } from '../publicaciones/tipos.ts';
import type { Calificacion, ServicioCalificaciones } from './tipos.ts';

const POR_PAGINA = 20;

const resumen = z.object({ promedio: z.number(), cantidad: z.number() }).nullable().default(null);

const documentoPersona = z.object({
  nombre: z.string(),
  comuna: z.string(),
  foto: z.string().nullable().default(null),
  verified: z.boolean().default(false),
  calificaciones: z
    .object({ trabajador: resumen, empleador: resumen })
    .default({ trabajador: null, empleador: null }),
});

const documentoCalificacion = z.object({
  autorId: z.string(),
  autorNombre: z.string(),
  paraRol: z.enum(['trabajador', 'empleador']),
  categoria: z.string(),
  nota: z.number(),
  comentario: z.string(),
  creadoEn: z.instanceof(Timestamp).transform((fecha) => fecha.toDate()),
});

export function crearServicioCalificaciones({
  db,
  functions,
}: Pick<ServiciosFirebase, 'db' | 'functions'>): ServicioCalificaciones {
  const calificar = httpsCallable(functions, 'calificar', { timeout: 20_000 });

  async function pedirPagina(
    uid: string,
    desde?: QueryDocumentSnapshot,
  ): Promise<Pagina<Calificacion>> {
    const { docs } = await getDocsFromServer(
      query(
        collection(db, 'reviews'),
        where('paraId', '==', uid),
        orderBy('creadoEn', 'desc'),
        ...(desde ? [startAfter(desde)] : []),
        limit(POR_PAGINA),
      ),
    );
    const ultimo = docs.at(-1);
    return {
      items: docs.map((d) => ({ ...documentoCalificacion.parse(d.data()), id: d.id })),
      siguiente: ultimo && docs.length === POR_PAGINA ? () => pedirPagina(uid, ultimo) : null,
    };
  }

  return {
    async calificar(trabajoId, { nota, comentario }) {
      await calificar({ trabajoId, nota, comentario });
    },
    async leerPersona(uid) {
      const documento = await getDocFromServer(doc(db, 'users', uid));
      if (!documento.exists()) return null;
      const { verified, ...datos } = documentoPersona.parse(documento.data());
      return { ...datos, verificada: verified, uid };
    },
    recibidas: (uid) => pedirPagina(uid),
  };
}
