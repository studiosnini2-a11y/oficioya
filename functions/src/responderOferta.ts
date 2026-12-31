import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat, refPostulacion } from './chats.ts';
import { exigirIdentidad, exigirOtraIdentidad } from './identidad.ts';
import { EN_REVISION, estaDisponible, estaEnRevision, estaPorAcordar } from './ofertas.ts';
import { idFirestore, leerDatos } from './peticion.ts';

const esquema = z.object({ trabajoId: idFirestore, ofertaId: idFirestore, acepta: z.boolean() });

/**
 * El trabajador acepta o rechaza la oferta que tiene en su chat. Al aceptar,
 * el trabajo queda asignado: la transacción impide que otra persona lo tome.
 * A quienes no fueron elegidos les avisa alCambiarPublicacion.ts.
 */
export const responderOferta = onCall(async (peticion) => {
  const { uid, trabajoId, ofertaId, acepta } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);
  const chat = refChat(trabajoId, uid);

  await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docChat] = await transaccion.getAll(refTrabajo, chat);
    const trabajo = docTrabajo?.data();
    const actual = docChat?.data();
    const oferta = actual?.oferta;
    if (!trabajo || !actual || !oferta) {
      throw new HttpsError('not-found', 'No encontramos esa oferta.');
    }
    if (oferta.id !== ofertaId) {
      throw new HttpsError('failed-precondition', 'La oferta cambió. Revísala antes de responder.');
    }
    const respuesta = acepta ? 'ACCEPTED' : 'REJECTED';
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (oferta.estado === respuesta) return;
    if (oferta.estado !== 'SENT') {
      throw new HttpsError('failed-precondition', 'Ya respondiste esta oferta.');
    }
    // Sin aprobación no se acepta. Rechazar la oferta se puede siempre.
    if (acepta && estaEnRevision(trabajo.status)) {
      throw new HttpsError('failed-precondition', EN_REVISION);
    }
    const sigueVigente = estaPorAcordar(trabajo.status) || estaEnRevision(trabajo.status);
    if (!sigueVigente || !estaDisponible(actual.postulacion)) {
      throw new HttpsError('failed-precondition', 'Este trabajo ya no está disponible.');
    }
    if (acepta && oferta.fecha.toMillis() <= Date.now()) {
      throw new HttpsError(
        'failed-precondition',
        'La fecha de esta oferta ya pasó. Pide otra con una fecha nueva.',
      );
    }
    if (acepta) {
      const [propio, otro] = await transaccion.getAll(
        db.doc(`users/${uid}`),
        db.doc(`users/${actual.clientId}`),
      );
      exigirIdentidad(propio?.data(), 'aceptar una oferta');
      exigirOtraIdentidad(otro?.data());
    }

    const ahora = FieldValue.serverTimestamp();
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: actual.clientId,
      texto: acepta ? 'Oferta aceptada. El trabajo está en curso.' : 'Oferta rechazada.',
      sinLeer: actual.noLeidos[actual.clientId] ?? 0,
    });
    transaccion.set(
      chat,
      {
        oferta: { estado: respuesta },
        ...(acepta && { postulacion: 'ACCEPTED', trabajoEstado: 'IN_PROGRESS' }),
        ...aviso,
      },
      { merge: true },
    );
    if (!acepta) return;
    transaccion.update(refTrabajo, {
      status: 'IN_PROGRESS',
      workerId: uid,
      acuerdo: { monto: oferta.monto, fecha: oferta.fecha },
      aceptadoEn: ahora,
      actualizadoEn: ahora,
    });
    // Una contratación directa no tiene postulación.
    if (actual.postulacion === 'APPLIED') {
      transaccion.update(refPostulacion(trabajoId, uid), {
        status: 'ACCEPTED',
        actualizadoEn: ahora,
      });
    }
  });
  return { ok: true };
});
