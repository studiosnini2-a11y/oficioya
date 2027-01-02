import { FieldValue, getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { idFirestore, leerDatos } from './peticion.ts';

const publicacion = { tipo: z.enum(['trabajo', 'oficio']), id: idFirestore };
/** Cuándo se editó por última vez lo que leyó la administración, en milisegundos. */
const version = z.number().int();
/** Los límites se repiten en src/reclamos/esquemas.ts. */
const motivo = z.string().trim().min(10).max(500);

const esquema = z.discriminatedUnion('decision', [
  z.object({ ...publicacion, decision: z.literal('aprobar'), version }),
  z.object({ ...publicacion, decision: z.literal('rechazar'), version, motivo }),
  z.object({ ...publicacion, decision: z.literal('darDeBaja'), motivo }),
]);

const COLECCION = { trabajo: 'jobs', oficio: 'services' };

const CAMBIOS = {
  aprobar: { desde: ['PENDING_REVIEW'], hasta: 'OPEN' },
  rechazar: { desde: ['PENDING_REVIEW'], hasta: 'REJECTED' },
  darDeBaja: { desde: ['PENDING_REVIEW', 'OPEN', 'REJECTED'], hasta: 'TAKEN_DOWN' },
};

/**
 * Aprueba, rechaza o da de baja un trabajo o un oficio. Solo para quienes están
 * en la colección `admins`. No toca trabajos con un acuerdo ni contrataciones
 * directas: no son públicos. A quienes postularon les avisa alCambiarPublicacion.ts.
 */
export const revisarPublicacion = onCall(async (peticion) => {
  const { uid, tipo, id, ...datos } = leerDatos(peticion, esquema);
  const { desde, hasta } = CAMBIOS[datos.decision];
  const motivoRevision = datos.decision === 'aprobar' ? null : datos.motivo;
  const db = getFirestore();
  const ref = db.doc(`${COLECCION[tipo]}/${id}`);

  await db.runTransaction(async (transaccion) => {
    const [docAdmin, docPublicacion] = await transaccion.getAll(db.doc(`admins/${uid}`), ref);
    if (!docAdmin?.exists) {
      throw new HttpsError('permission-denied', 'Solo la administración puede revisar publicaciones.');
    }
    const actual: DocumentData | undefined = docPublicacion?.data();
    if (!actual) {
      throw new HttpsError('failed-precondition', 'Esta publicación ya no existe.');
    }
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (actual.status === hasta && (actual.motivoRevision ?? null) === motivoRevision) return;
    if (!desde.includes(actual.status)) {
      throw new HttpsError('failed-precondition', 'Esta publicación ya cambió de estado.');
    }
    // Nadie aprueba algo distinto de lo que leyó.
    if (datos.decision !== 'darDeBaja' && actual.actualizadoEn.toMillis() !== datos.version) {
      throw new HttpsError(
        'failed-precondition',
        'La publicación cambió mientras la revisabas. Lee la versión nueva antes de decidir.',
      );
    }
    if (datos.decision === 'aprobar') {
      const autorId = tipo === 'trabajo' ? actual.clientId : actual.workerId;
      const autor = (await transaccion.get(db.doc(`users/${autorId}`))).data();
      if (autor?.verified !== true) {
        throw new HttpsError(
          'failed-precondition',
          'Quien la publicó aún no verifica su identidad. No se puede aprobar.',
        );
      }
    }
    // No cambia actualizadoEn: esa fecha es la de la última edición de su dueño.
    transaccion.update(ref, {
      status: hasta,
      motivoRevision,
      revisadoEn: FieldValue.serverTimestamp(),
    });
  });
  return { ok: true };
});
