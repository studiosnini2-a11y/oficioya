import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { guardarAviso, refChat } from './chats.ts';
import { leerPeticion } from './peticion.ts';

/**
 * Cada parte confirma por su lado que el trabajo se hizo. Con las dos, queda
 * COMPLETED. Cuando haya pagos en la app (etapa 7), antes pasará por PENDING_RELEASE.
 */
export const marcarRealizado = onCall(async (peticion) => {
  const { uid, trabajoId } = leerPeticion(peticion);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);

  await db.runTransaction(async (transaccion) => {
    const trabajo = (await transaccion.get(refTrabajo)).data();
    if (!trabajo || (trabajo.clientId !== uid && trabajo.workerId !== uid)) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    const marcados: string[] = trabajo.realizadoPor ?? [];
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (marcados.includes(uid)) return;
    if (trabajo.status !== 'IN_PROGRESS') {
      throw new HttpsError('failed-precondition', 'Este trabajo no está en curso.');
    }
    const chat = refChat(trabajoId, trabajo.workerId);
    const actual = (await transaccion.get(chat)).data();
    if (!actual) throw new HttpsError('not-found', 'No encontramos ese trabajo.');

    const ahora = FieldValue.serverTimestamp();
    const otra = uid === trabajo.clientId ? trabajo.workerId : trabajo.clientId;
    const ambos = marcados.includes(otra);
    const status = ambos ? 'COMPLETED' : 'IN_PROGRESS';
    const realizadoPor = [...marcados, uid];
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: otra,
      texto: ambos
        ? 'Ambos marcaron el trabajo como realizado. Ya se pueden calificar.'
        : 'Trabajo marcado como realizado. Falta que la otra persona lo confirme.',
      sinLeer: actual.noLeidos[otra] ?? 0,
    });
    transaccion.set(chat, { realizadoPor, trabajoEstado: status, ...aviso }, { merge: true });
    transaccion.update(refTrabajo, {
      realizadoPor,
      status,
      actualizadoEn: ahora,
      ...(ambos && { completadoEn: ahora }),
    });
  });
  return { ok: true };
});
