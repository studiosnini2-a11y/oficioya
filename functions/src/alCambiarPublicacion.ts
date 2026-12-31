import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { guardarAviso, refPostulacion } from './chats.ts';
import { borrarFotosQuitadas } from './fotos.ts';
import { actualizarCopias } from './lotes.ts';
import { estaDisponible, estaEnRevision } from './ofertas.ts';

/**
 * Lleva el título y el estado del trabajo a sus chats. Avisa si se canceló o se
 * dio de baja y, si alguien lo tomó, cierra los chats de las demás postulaciones.
 * Un título que aún no se aprueba no se copia.
 */
async function actualizarChats(trabajoId: string) {
  const db = getFirestore();
  await actualizarCopias(
    db.doc(`jobs/${trabajoId}`),
    db.collection('chats').where('jobId', '==', trabajoId),
    (transaccion, trabajo, copia) => {
      const chat = copia.data();
      // Si Firebase repite el evento, el aviso no se duplica.
      const recienCerrado =
        chat.trabajoEstado !== trabajo.status && estaDisponible(chat.postulacion);
      const dadoDeBaja = trabajo.status === 'TAKEN_DOWN';
      // No se dice a quién eligieron.
      const noElegido =
        trabajo.workerId !== undefined &&
        trabajo.workerId !== chat.workerId &&
        chat.postulacion === 'APPLIED';
      let texto: string | undefined;
      if (noElegido) texto = 'El trabajo se asignó a otra persona.';
      else if (recienCerrado && dadoDeBaja) texto = 'La administración dio de baja esta publicación.';
      else if (recienCerrado && trabajo.status === 'CANCELLED') texto = 'Trabajo cancelado.';
      if (noElegido) {
        transaccion.update(refPostulacion(trabajoId, chat.workerId), {
          status: 'NOT_SELECTED',
          actualizadoEn: FieldValue.serverTimestamp(),
        });
      }
      transaccion.set(
        copia.ref,
        {
          ...(!dadoDeBaja && !estaEnRevision(trabajo.status) && { titulo: trabajo.titulo }),
          trabajoEstado: trabajo.status,
          ...(noElegido && { postulacion: 'NOT_SELECTED' }),
          ...(texto &&
            guardarAviso(transaccion, copia.ref, {
              autorId: dadoDeBaja ? 'administracion' : chat.clientId,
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
