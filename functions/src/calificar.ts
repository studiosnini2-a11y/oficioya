import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { idFirestore, leerDatos } from './peticion.ts';

/** Estos límites se repiten en src/calificaciones/esquema.ts. */
const esquema = z.object({
  trabajoId: idFirestore,
  nota: z.number().int().min(1).max(5),
  comentario: z.string().trim().max(500),
});

/**
 * Cada parte califica a la otra, una sola vez y solo si el trabajo se realizó.
 * Si hubo un reclamo, puede hacerlo quien decidió la administración.
 * El promedio se actualiza en la misma transacción, separado por rol.
 */
export const calificar = onCall(async (peticion) => {
  const { uid, trabajoId, nota, comentario } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);
  // El ID fijo impide que una persona califique dos veces el mismo trabajo.
  const refCalificacion = db.doc(`reviews/${trabajoId}_${uid}`);

  await db.runTransaction(async (transaccion) => {
    const trabajo = (await transaccion.get(refTrabajo)).data();
    if (!trabajo || (trabajo.clientId !== uid && trabajo.workerId !== uid)) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }
    const permitidos: string[] | undefined = trabajo.puedenCalificar;
    if (permitidos && !permitidos.includes(uid)) {
      throw new HttpsError(
        'failed-precondition',
        'Al resolver el reclamo, la administración decidió que no calificas este trabajo.',
      );
    }
    if (!permitidos && trabajo.status !== 'COMPLETED') {
      throw new HttpsError('failed-precondition', 'Podrás calificar cuando el trabajo esté realizado.');
    }
    const califica = uid === trabajo.clientId ? 'empleador' : 'trabajador';
    const paraRol = califica === 'empleador' ? 'trabajador' : 'empleador';
    const paraId: string = califica === 'empleador' ? trabajo.workerId : trabajo.clientId;
    const chat = refChat(trabajoId, trabajo.workerId);
    const refPersona = db.doc(`users/${paraId}`);
    const [docAnterior, docChat, docAutor, docPersona] = await transaccion.getAll(
      refCalificacion,
      chat,
      db.doc(`users/${uid}`),
      refPersona,
    );
    const anterior = docAnterior?.data();
    const actual = docChat?.data();
    const autor = docAutor?.data();
    const persona = docPersona?.data();
    if (anterior) {
      // Repetir la misma petición no es un error: ya quedó como se pidió.
      if (anterior.nota === nota && anterior.comentario === comentario) return;
      throw new HttpsError('failed-precondition', 'Ya calificaste este trabajo.');
    }
    if (!actual || !autor || !persona) {
      throw new HttpsError('not-found', 'No encontramos ese trabajo.');
    }

    transaccion.create(refCalificacion, {
      jobId: trabajoId,
      autorId: uid,
      autorNombre: autor.nombre,
      paraId,
      paraRol,
      categoria: trabajo.categoria,
      nota,
      comentario,
      creadoEn: FieldValue.serverTimestamp(),
    });
    const previo = persona.calificaciones?.[paraRol] ?? { suma: 0, cantidad: 0 };
    const suma = previo.suma + nota;
    const cantidad = previo.cantidad + 1;
    transaccion.update(refPersona, {
      [`calificaciones.${paraRol}`]: {
        suma,
        cantidad,
        promedio: Math.round((suma / cantidad) * 10) / 10,
      },
    });
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId,
      texto: `${autor.nombre} dejó una calificación.`,
      sinLeer: actual.noLeidos[paraId] ?? 0,
    });
    transaccion.set(
      chat,
      { calificadoPor: FieldValue.arrayUnion(uid), ...aviso },
      { merge: true },
    );
  });
  return { ok: true };
});
