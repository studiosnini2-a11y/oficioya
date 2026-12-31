import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { idFirestore, leerDatos } from './peticion.ts';

const esquema = z.object({ trabajoId: idFirestore, motivo: z.string().trim().min(10).max(500) });

/**
 * Cancela un trabajo ya aceptado, por ejemplo si alguien no llegó. Puede hacerlo
 * cualquiera de las dos partes, siempre que nadie lo haya marcado como realizado:
 * desde ahí, un desacuerdo se resuelve con un reclamo.
 */
export const cancelarEnCurso = onCall(async (peticion) => {
  const { uid, trabajoId, motivo } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);

  await db.runTransaction(async (transaccion) => {
    const trabajo = (await transaccion.get(refTrabajo)).data();
    if (!trabajo || (trabajo.clientId !== uid && trabajo.workerId !== uid)) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (trabajo.status === 'CANCELLED' && trabajo.canceladoPor === uid) return;
    if (trabajo.status !== 'IN_PROGRESS') {
      throw new HttpsError('failed-precondition', 'Este trabajo no está en curso.');
    }
    if (trabajo.realizadoPor?.length > 0) {
      throw new HttpsError(
        'failed-precondition',
        'Ya se marcó como realizado. Si no están de acuerdo, abre un reclamo.',
      );
    }
    const chat = refChat(trabajoId, trabajo.workerId);
    const actual = (await transaccion.get(chat)).data();
    if (!actual) throw new HttpsError('not-found', 'No encontramos ese trabajo.');

    const ahora = FieldValue.serverTimestamp();
    const otra = uid === trabajo.clientId ? trabajo.workerId : trabajo.clientId;
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: otra,
      texto: `Trabajo cancelado. Motivo: ${motivo}`,
      sinLeer: actual.noLeidos[otra] ?? 0,
    });
    transaccion.set(
      chat,
      { trabajoEstado: 'CANCELLED', canceladoPor: uid, ...aviso },
      { merge: true },
    );
    transaccion.update(refTrabajo, {
      status: 'CANCELLED',
      canceladoPor: uid,
      motivoCancelacion: motivo,
      canceladoEn: ahora,
      actualizadoEn: ahora,
    });
  });
  return { ok: true };
});
