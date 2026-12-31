import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { estaEnRevision, estaPorAcordar } from './ofertas.ts';
import { leerPeticion } from './peticion.ts';

/**
 * Cancela un trabajo publicado, en revisión o rechazado, o una contratación directa. Solo su dueño y
 * solo si nadie lo ha tomado; si ya lo tomaron, va cancelarEnCurso.ts. A las otras personas les avisa alCambiarPublicacion.ts.
 */
export const cancelarTrabajo = onCall(async (peticion) => {
  const { uid, trabajoId } = leerPeticion(peticion);
  const db = getFirestore();
  const ref = db.doc(`jobs/${trabajoId}`);
  await db.runTransaction(async (transaccion) => {
    const trabajo = (await transaccion.get(ref)).data();
    // Misma respuesta si no existe o es ajeno: no se revela cuál de las dos.
    if (!trabajo || trabajo.clientId !== uid) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (trabajo.status === 'CANCELLED') return;
    if (!estaPorAcordar(trabajo.status) && !estaEnRevision(trabajo.status)) {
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
