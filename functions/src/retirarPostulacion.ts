import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { guardarAviso, refChat, refPostulacion } from './chats.ts';
import { estaEnRevision } from './ofertas.ts';
import { leerPeticion } from './peticion.ts';

/** Retira la postulación propia. No toca las de otras personas ni el trabajo. */
export const retirarPostulacion = onCall(async (peticion) => {
  const { uid, trabajoId } = leerPeticion(peticion);
  const db = getFirestore();
  const chat = refChat(trabajoId, uid);

  await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docChat] = await transaccion.getAll(db.doc(`jobs/${trabajoId}`), chat);
    const trabajo = docTrabajo?.data();
    const actual = docChat?.data();
    if (!trabajo || !actual) {
      throw new HttpsError('not-found', 'No encontramos esa postulación.');
    }
    if (actual.postulacion === 'WITHDRAWN') return;
    if (trabajo.status !== 'OPEN' && !estaEnRevision(trabajo.status)) {
      throw new HttpsError('failed-precondition', 'Esta postulación ya no se puede retirar.');
    }
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: actual.clientId,
      texto: 'Postulación retirada.',
      sinLeer: actual.noLeidos[actual.clientId] ?? 0,
    });
    transaccion.set(chat, { postulacion: 'WITHDRAWN', oferta: null, ...aviso }, { merge: true });
    transaccion.update(refPostulacion(trabajoId, uid), {
      status: 'WITHDRAWN',
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  });
  return { ok: true };
});
