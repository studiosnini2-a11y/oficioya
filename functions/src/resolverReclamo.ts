import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { idFirestore, leerDatos } from './peticion.ts';

const esquema = z.object({
  trabajoId: idFirestore,
  resultado: z.enum(['COMPLETED', 'CANCELLED']),
  califican: z.enum(['ambos', 'empleador', 'trabajador', 'ninguno']),
  explicacion: z.string().trim().min(10).max(500),
});

/**
 * Cierra un reclamo: el trabajo queda realizado o cancelado, y ambas partes
 * reciben la explicación. También decide quién puede calificar, aunque el
 * trabajo quede cancelado: por ejemplo, solo el empleador si nadie llegó. Solo para quienes están en la colección `admins`,
 * y nunca sobre un trabajo propio.
 */
export const resolverReclamo = onCall(async (peticion) => {
  const { uid, trabajoId, resultado, califican, explicacion } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);
  const refReclamo = db.doc(`disputes/${trabajoId}`);

  await db.runTransaction(async (transaccion) => {
    const [docAdmin, docReclamo] = await transaccion.getAll(db.doc(`admins/${uid}`), refReclamo);
    if (!docAdmin?.exists) {
      throw new HttpsError('permission-denied', 'Solo la administración puede resolver reclamos.');
    }
    const reclamo = docReclamo?.data();
    if (!reclamo) throw new HttpsError('not-found', 'No encontramos ese reclamo.');
    if (reclamo.participantes.includes(uid)) {
      throw new HttpsError('failed-precondition', 'No puedes resolver un reclamo en que participas.');
    }
    if (reclamo.estado !== 'OPEN') {
      const { resolucion } = reclamo;
      // Repetir la petición no es un error: ya quedó como se pidió.
      if (
        resolucion.porId === uid &&
        resolucion.resultado === resultado &&
        resolucion.califican === califican &&
        resolucion.explicacion === explicacion
      ) {
        return;
      }
      throw new HttpsError('failed-precondition', 'Este reclamo ya se resolvió.');
    }
    const { clientId, workerId } = reclamo;
    const chat = refChat(trabajoId, workerId);
    const actual = (await transaccion.get(chat)).data();
    if (!actual) throw new HttpsError('not-found', 'No encontramos ese reclamo.');

    const ahora = FieldValue.serverTimestamp();
    const realizado = resultado === 'COMPLETED';
    const partes = [
      { rol: 'empleador', id: clientId, nombre: actual.clientNombre },
      { rol: 'trabajador', id: workerId, nombre: actual.workerNombre },
    ].filter(({ rol }) => califican === 'ambos' || califican === rol);
    const puedenCalificar = partes.map(({ id }) => id);
    const quienes =
      califican === 'ambos'
        ? 'Ambos pueden calificar.'
        : partes[0]
          ? `Solo ${partes[0].nombre} puede calificar.`
          : 'Nadie puede calificar.';
    transaccion.update(refReclamo, {
      estado: 'RESOLVED',
      resolucion: { resultado, califican, explicacion, porId: uid, en: ahora },
    });
    transaccion.update(refTrabajo, {
      status: resultado,
      puedenCalificar,
      actualizadoEn: ahora,
      ...(realizado ? { completadoEn: ahora } : { canceladoEn: ahora }),
    });
    const aviso = guardarAviso(transaccion, chat, {
      autorId: 'administracion',
      paraId: clientId,
      texto: `Reclamo resuelto: el trabajo queda ${realizado ? 'realizado' : 'cancelado'}. ${explicacion} ${quienes}`,
      sinLeer: actual.noLeidos[clientId] ?? 0,
    });
    transaccion.set(
      chat,
      {
        trabajoEstado: resultado,
        puedenCalificar,
        ...aviso,
        noLeidos: { ...aviso.noLeidos, [workerId]: (actual.noLeidos[workerId] ?? 0) + 1 },
      },
      { merge: true },
    );
  });
  return { ok: true };
});
