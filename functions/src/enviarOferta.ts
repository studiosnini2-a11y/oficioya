import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { exigirIdentidad } from './identidad.ts';
import {
  camposOferta,
  crearOferta,
  EN_REVISION,
  estaDisponible,
  estaEnRevision,
  estaPorAcordar,
  leerFecha,
  textoOferta,
} from './ofertas.ts';
import { idFirestore, idPersona, leerDatos } from './peticion.ts';

const esquema = z.object({ trabajoId: idFirestore, workerId: idPersona, ...camposOferta });

/** Envía una oferta en el chat. Si había otra sin aceptar, la reemplaza. */
export const enviarOferta = onCall(async (peticion) => {
  const { uid, trabajoId, workerId, monto, ...datos } = leerDatos(peticion, esquema);
  const fecha = leerFecha(datos.fecha);
  const db = getFirestore();
  const chat = refChat(trabajoId, workerId);

  await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docChat, docPerfil] = await transaccion.getAll(
      db.doc(`jobs/${trabajoId}`),
      chat,
      db.doc(`users/${uid}`),
    );
    const trabajo = docTrabajo?.data();
    const actual = docChat?.data();
    if (!trabajo || !actual || trabajo.clientId !== uid) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    if (estaEnRevision(trabajo.status)) throw new HttpsError('failed-precondition', EN_REVISION);
    if (!estaPorAcordar(trabajo.status)) {
      throw new HttpsError('failed-precondition', 'Este trabajo ya no recibe ofertas.');
    }
    if (!estaDisponible(actual.postulacion)) {
      throw new HttpsError('failed-precondition', 'Esta persona ya retiró su postulación.');
    }
    exigirIdentidad(docPerfil?.data(), 'enviar una oferta');
    // Repetir la petición no es un error: esa misma oferta ya espera respuesta.
    const anterior = actual.oferta;
    if (
      anterior?.estado === 'SENT' &&
      anterior.monto === monto &&
      anterior.fecha.isEqual(fecha)
    ) {
      return;
    }
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: workerId,
      texto: textoOferta(monto, fecha),
      sinLeer: actual.noLeidos[workerId] ?? 0,
    });
    transaccion.set(chat, { oferta: crearOferta(monto, fecha), ...aviso }, { merge: true });
  });
  return { ok: true };
});
