import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { guardarAviso, refChat, refPostulacion } from './chats.ts';
import { exigirIdentidad, exigirOtraIdentidad } from './identidad.ts';
import { leerPeticion } from './peticion.ts';
import { enPesos } from './textos.ts';

/** Postula a un trabajo y abre el chat con quien lo publicó. Devuelve el ID del chat. */
export const postular = onCall(async (peticion) => {
  const { uid, trabajoId } = leerPeticion(peticion);
  const db = getFirestore();
  const chat = refChat(trabajoId, uid);
  const postulacion = refPostulacion(trabajoId, uid);

  await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docChat, docPerfil] = await transaccion.getAll(
      db.doc(`jobs/${trabajoId}`),
      chat,
      db.doc(`users/${uid}`),
    );
    const trabajo = docTrabajo?.data();
    const anterior = docChat?.data();
    const perfil = docPerfil?.data();

    if (!trabajo) throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    if (trabajo.clientId === uid) {
      throw new HttpsError('failed-precondition', 'No puedes postular a tu propio trabajo.');
    }
    // Repetir la petición no es un error: el chat ya existe y se abre.
    if (anterior && anterior.postulacion !== 'WITHDRAWN') return;
    const vencido = trabajo.fecha instanceof Timestamp && trabajo.fecha.toMillis() <= Date.now();
    if (trabajo.status !== 'OPEN' || vencido) {
      throw new HttpsError('failed-precondition', 'Este trabajo ya no recibe postulaciones.');
    }
    if (!perfil) {
      throw new HttpsError('failed-precondition', 'Completa tu perfil antes de postular.');
    }
    exigirIdentidad(perfil, 'postular');
    const empleador = (await transaccion.get(db.doc(`users/${trabajo.clientId}`))).data();
    exigirOtraIdentidad(empleador);

    const ahora = FieldValue.serverTimestamp();
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: trabajo.clientId,
      texto: `Postulación a "${trabajo.titulo}" por ${enPesos(trabajo.monto)}.`,
      sinLeer: anterior?.noLeidos?.[trabajo.clientId] ?? 0,
    });
    transaccion.set(
      postulacion,
      {
        jobId: trabajoId,
        clientId: trabajo.clientId,
        workerId: uid,
        monto: trabajo.monto,
        status: 'APPLIED',
        actualizadoEn: ahora,
        ...(!anterior && { creadoEn: ahora }),
      },
      { merge: true },
    );
    transaccion.set(
      chat,
      {
        jobId: trabajoId,
        clientId: trabajo.clientId,
        clientNombre: empleador?.nombre ?? trabajo.nombre,
        clientFoto: empleador?.foto ?? null,
        workerId: uid,
        workerNombre: perfil.nombre,
        workerFoto: perfil.foto ?? null,
        participantes: [trabajo.clientId, uid],
        titulo: trabajo.titulo,
        trabajoEstado: trabajo.status,
        postulacion: 'APPLIED',
        oferta: null,
        ...aviso,
        noLeidos: { [uid]: 0, ...aviso.noLeidos },
        ...(!anterior && { creadoEn: ahora }),
      },
      { merge: true },
    );
  });
  return { chatId: chat.id };
});
