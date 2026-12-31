import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

/** Cancela un trabajo publicado. Solo su dueño y solo si nadie lo ha tomado. */
export const cancelarTrabajo = onCall(async ({ auth, data }) => {
  if (!auth) throw new HttpsError('unauthenticated', 'Falta iniciar sesión.');

  const id: unknown = data?.trabajoId;
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{20}$/.test(id)) {
    throw new HttpsError('invalid-argument', 'El trabajo no es válido.');
  }

  const db = getFirestore();
  const ref = db.doc(`jobs/${id}`);
  await db.runTransaction(async (transaccion) => {
    const trabajo = (await transaccion.get(ref)).data();
    // Misma respuesta si no existe o es ajeno: no se revela cuál de las dos.
    if (!trabajo || trabajo.clientId !== auth.uid) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (trabajo.status === 'CANCELLED') return;
    if (trabajo.status !== 'OPEN') {
      throw new HttpsError('failed-precondition', 'Este trabajo ya no se puede cancelar.');
    }
    transaccion.update(ref, {
      status: 'CANCELLED',
      canceladoEn: FieldValue.serverTimestamp(),
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  });
  return { ok: true };
});
