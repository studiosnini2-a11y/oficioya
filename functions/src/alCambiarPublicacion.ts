import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { guardarAviso, refPostulacion } from './chats.ts';
import { borrarFotosQuitadas } from './fotos.ts';
import { actualizarCopias } from './lotes.ts';
import { estaDisponible } from './ofertas.ts';

/**
 * Lleva el título y el estado del trabajo a sus chats. Avisa si se canceló y,
 * si alguien lo tomó, cierra los chats de las demás postulaciones.
 */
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
        estaDisponible(chat.postulacion);
      // No se dice a quién eligieron.
      const noElegido =
        trabajo.workerId !== undefined &&
        trabajo.workerId !== chat.workerId &&
        chat.postulacion === 'APPLIED';
      const texto = recienCancelado
        ? 'Trabajo cancelado.'
        : noElegido && 'El trabajo se asignó a otra persona.';
      if (noElegido) {
        transaccion.update(refPostulacion(trabajoId, chat.workerId), {
          status: 'NOT_SELECTED',
          actualizadoEn: FieldValue.serverTimestamp(),
        });
      }
      transaccion.set(
        copia.ref,
        {
          titulo: trabajo.titulo,
          trabajoEstado: trabajo.status,
          ...(noElegido && { postulacion: 'NOT_SELECTED' }),
          ...(texto &&
            guardarAviso(transaccion, copia.ref, {
              autorId: chat.clientId,
              paraId: chat.workerId,
              texto,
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
