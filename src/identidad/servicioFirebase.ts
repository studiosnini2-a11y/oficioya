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
import { getBlob, ref } from 'firebase/storage';
import { z } from 'zod';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import type { Pagina } from '../publicaciones/tipos.ts';
import { CONSENTIMIENTO } from './consentimiento.ts';
import type { EstadoIdentidad, Identidad, ServicioIdentidad } from './tipos.ts';

const POR_PAGINA = 20;

const documentoIdentidad = z.object({
  envioId: z.string(),
  nombre: z.string(),
  rut: z.string(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  motivoRevision: z.string().nullable(),
  enviadoEn: z.instanceof(Timestamp).transform((fecha) => fecha.toDate()),
});

/** El contenido de una foto como texto, para enviarla junto con los demás datos. */
function enBase64(foto: Blob): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(',')[1] ?? '');
    lector.onerror = () => rechazar(lector.error ?? new Error('No se pudo leer la foto'));
    lector.readAsDataURL(foto);
  });
}

export function crearServicioIdentidad({
  db,
  functions,
  storage,
}: Pick<ServiciosFirebase, 'db' | 'functions' | 'storage'>): ServicioIdentidad {
  // Más tiempo que las demás: lleva tres fotos.
  const enviar = httpsCallable(functions, 'enviarIdentidad', { timeout: 120_000 });
  const revisar = httpsCallable(functions, 'revisarIdentidad', { timeout: 20_000 });

  async function pedirPagina(
    estado: EstadoIdentidad,
    desde?: QueryDocumentSnapshot,
  ): Promise<Pagina<Identidad>> {
    const { docs } = await getDocsFromServer(
      query(
        collection(db, 'identity'),
        where('status', '==', estado),
        orderBy('enviadoEn', 'desc'),
        ...(desde ? [startAfter(desde)] : []),
        limit(POR_PAGINA),
      ),
    );
    const ultimo = docs.at(-1);
    return {
      items: docs.map((d) => ({ ...documentoIdentidad.parse(d.data()), id: d.id })),
      siguiente: ultimo && docs.length === POR_PAGINA ? () => pedirPagina(estado, ultimo) : null,
    };
  }

  return {
    nuevoId: () => doc(collection(db, 'identity')).id,
    async leer(uid) {
      const documento = await getDocFromServer(doc(db, 'identity', uid));
      return documento.exists() ? { ...documentoIdentidad.parse(documento.data()), id: uid } : null;
    },
    async enviar(envioId, { rut, fotos }) {
      const [frente, reverso, selfie] = await Promise.all([
        enBase64(fotos.frente),
        enBase64(fotos.reverso),
        enBase64(fotos.selfie),
      ]);
      await enviar({
        envioId,
        rut,
        consentimiento: CONSENTIMIENTO.version,
        fotos: { frente, reverso, selfie },
      });
    },
    listar: (estado) => pedirPagina(estado),
    // Se descarga con el permiso de quien mira. Una dirección, en cambio, la
    // podría abrir cualquiera que la tuviera.
    verDocumento: ({ id, envioId }, documento) =>
      getBlob(ref(storage, `identidades/${id}/${envioId}/${documento}`)),
    async revisar({ id, envioId, nombre }, decision) {
      await revisar({
        personaId: id,
        envioId,
        ...decision,
        ...(decision.decision === 'aprobar' && { nombre }),
      });
    },
  };
}
