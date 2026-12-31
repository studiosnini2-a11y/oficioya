import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { guardarAviso } from './chats.ts';
import { borrarFotosQuitadas } from './fotos.ts';
import { actualizarCopias } from './lotes.ts';

/** Lleva el título y el estado del trabajo a sus chats. Si se canceló, deja un aviso. */
async function actualizarChats(trabajoId: string) {
  const db = getFirestore();
  await actualizarCopias(
    db.doc(`jobs/${trabajoId}`),
    db.collection('chats').where('jobId', '==', trabajoId),
    (transaccion, trabajo, copia) => {
      const chat = copia.data();
      // Si Firebase repite el evento, el aviso no se duplica.
      const recienCancelado =
        trabajo.status === 'CANCELLED' &&
        chat.trabajoEstado !== 'CANCELLED' &&
        chat.postulacion === 'APPLIED';
      transaccion.set(
        copia.ref,
        {
          titulo: trabajo.titulo,
          trabajoEstado: trabajo.status,
          ...(recienCancelado &&
            guardarAviso(transaccion, copia.ref, {
              autorId: chat.clientId,
              paraId: chat.workerId,
              texto: 'Trabajo cancelado.',
              sinLeer: chat.noLeidos[chat.workerId] ?? 0,
            })),
        },
        { merge: true },
      );
    },
  );
}

export const alCambiarTrabajo = onDocumentWritten('jobs/{id}', async ({ data, params }) => {
  const antes = data?.before.data();
  if (!antes) return;
  const despues = data?.after.data();
  if (despues && (antes.titulo !== despues.titulo || antes.status !== despues.status)) {
    await actualizarChats(params.id);
  }
  await borrarFotosQuitadas(
    `trabajos/${antes.clientId}/${params.id}`,
    antes.fotos,
    despues?.fotos,
  );
});

export const alCambiarOficio = onDocumentWritten('services/{id}', async ({ data, params }) => {
  const antes = data?.before.data();
  if (!antes) return;
  await borrarFotosQuitadas(
    `oficios/${antes.workerId}/${params.id}`,
    antes.fotos,
    data?.after.data()?.fotos,
  );
});
