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
import type { Reclamo, ServicioReclamos } from './tipos.ts';

const POR_PAGINA = 20;

const fecha = z.instanceof(Timestamp).transform((valor) => valor.toDate());

const documentoReclamo = z.object({
  chatId: z.string(),
  clientId: z.string(),
  clientNombre: z.string(),
  workerId: z.string(),
  workerNombre: z.string(),
  titulo: z.string(),
  acuerdo: z.object({ monto: z.number(), fecha }),
  realizadoPor: z.array(z.string()),
  canceladoPor: z.string().nullable(),
  abiertoPor: z.string(),
  motivo: z.string(),
  detalle: z.string(),
  estado: z.enum(['OPEN', 'RESOLVED']),
  resolucion: z
    .object({
      resultado: z.enum(['COMPLETED', 'CANCELLED']),
      califican: z.enum(['ambos', 'empleador', 'trabajador', 'ninguno']).nullable().default(null),
      explicacion: z.string(),
    })
    .nullable(),
  creadoEn: fecha,
});

export function crearServicioReclamos({
  db,
  functions,
}: Pick<ServiciosFirebase, 'db' | 'functions'>): ServicioReclamos {
  const funcion = (nombre: string) => {
    const llamar = httpsCallable(functions, nombre, { timeout: 20_000 });
    return async (datos: object) => {
      await llamar(datos);
    };
  };
  const cancelarEnCurso = funcion('cancelarEnCurso');
  const abrir = funcion('abrirReclamo');
  const resolver = funcion('resolverReclamo');

  async function pedirPagina(
    estado: Reclamo['estado'],
    desde?: QueryDocumentSnapshot,
  ): Promise<Pagina<Reclamo>> {
    const { docs } = await getDocsFromServer(
      query(
        collection(db, 'disputes'),
        where('estado', '==', estado),
        orderBy('creadoEn', 'desc'),
        ...(desde ? [startAfter(desde)] : []),
        limit(POR_PAGINA),
      ),
    );
    const ultimo = docs.at(-1);
    return {
      items: docs.map((d) => ({ ...documentoReclamo.parse(d.data()), id: d.id })),
      siguiente: ultimo && docs.length === POR_PAGINA ? () => pedirPagina(estado, ultimo) : null,
    };
  }

  return {
    cancelarEnCurso: (trabajoId, motivo) => cancelarEnCurso({ trabajoId, motivo }),
    abrir: (trabajoId, { motivo, detalle }) => abrir({ trabajoId, motivo, detalle }),
    esAdministracion: async (uid) => (await getDocFromServer(doc(db, 'admins', uid))).exists(),
    listar: (estado) => pedirPagina(estado),
    async leer(id) {
      const documento = await getDocFromServer(doc(db, 'disputes', id));
      return documento.exists() ? { ...documentoReclamo.parse(documento.data()), id } : null;
    },
    resolver: (trabajoId, { resultado, califican, explicacion }) =>
      resolver({ trabajoId, resultado, califican, explicacion }),
  };
}
