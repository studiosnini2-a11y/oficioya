import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { idFirestore, leerDatos } from './peticion.ts';

/** Los motivos y límites se repiten en src/reclamos/esquemas.ts. */
const esquema = z.object({
  trabajoId: idFirestore,
  motivo: z.enum([
    'No llegó',
    'El trabajo quedó mal o incompleto',
    'Problema con el pago',
    'Mal trato',
    'Otro',
  ]),
  detalle: z.string().trim().min(10).max(500),
});

/**
 * Abre un reclamo por un trabajo en curso, o por uno que la otra persona
 * canceló después de aceptarlo. Hay uno solo por trabajo: el trabajo queda
 * DISPUTED, y ninguna parte puede cerrarlo por su cuenta.
 */
export const abrirReclamo = onCall(async (peticion) => {
  const { uid, trabajoId, motivo, detalle } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);
  const refReclamo = db.doc(`disputes/${trabajoId}`);

  await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docReclamo] = await transaccion.getAll(refTrabajo, refReclamo);
    const trabajo = docTrabajo?.data();
    const anterior = docReclamo?.data();
    if (!trabajo || (trabajo.clientId !== uid && trabajo.workerId !== uid)) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    if (anterior) {
      // Repetir la petición no es un error: ese reclamo ya se guardó.
      if (
        anterior.abiertoPor === uid &&
        anterior.motivo === motivo &&
        anterior.detalle === detalle
      ) {
        return;
      }
      throw new HttpsError('failed-precondition', 'Este trabajo ya tiene un reclamo.');
    }
    const laOtraCancelo =
      trabajo.status === 'CANCELLED' && trabajo.canceladoPor && trabajo.canceladoPor !== uid;
    if (trabajo.status !== 'IN_PROGRESS' && !laOtraCancelo) {
      throw new HttpsError('failed-precondition', 'Este trabajo no admite reclamos.');
    }
    const chat = refChat(trabajoId, trabajo.workerId);
    const actual = (await transaccion.get(chat)).data();
    if (!actual) throw new HttpsError('not-found', 'No encontramos ese trabajo.');

    const ahora = FieldValue.serverTimestamp();
    const otra = uid === trabajo.clientId ? trabajo.workerId : trabajo.clientId;
    transaccion.create(refReclamo, {
      jobId: trabajoId,
      chatId: chat.id,
      participantes: actual.participantes,
      clientId: actual.clientId,
      clientNombre: actual.clientNombre,
      workerId: actual.workerId,
      workerNombre: actual.workerNombre,
      titulo: trabajo.titulo,
      acuerdo: trabajo.acuerdo,
      realizadoPor: trabajo.realizadoPor ?? [],
      canceladoPor: trabajo.canceladoPor ?? null,
      abiertoPor: uid,
      motivo,
      detalle,
      estado: 'OPEN',
      resolucion: null,
      creadoEn: ahora,
    });
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: otra,
      texto: `Reclamo abierto: ${motivo}. ${detalle}`,
      sinLeer: actual.noLeidos[otra] ?? 0,
    });
    transaccion.set(
      chat,
      { trabajoEstado: 'DISPUTED', conReclamo: true, ...aviso },
      { merge: true },
    );
    transaccion.update(refTrabajo, { status: 'DISPUTED', actualizadoEn: ahora });
  });
  return { ok: true };
});
