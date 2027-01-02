import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { idFirestore, idPersona, leerDatos } from './peticion.ts';

/** El envío indica qué documentos leyó la administración. */
const envio = { personaId: idPersona, envioId: idFirestore };

const esquema = z.discriminatedUnion('decision', [
  // El nombre que se comparó con el carnet.
  z.object({ ...envio, decision: z.literal('aprobar'), nombre: z.string() }),
  // Los límites del motivo se repiten en src/reclamos/esquemas.ts.
  z.object({
    ...envio,
    decision: z.literal('rechazar'),
    motivo: z.string().trim().min(10).max(500),
  }),
]);

/**
 * Aprueba o rechaza una identidad, y es lo único que cambia `verified`. Rechazar
 * una ya aprobada le quita la verificación. Solo para quienes están en `admins`.
 * Las fotos las borra alCambiarIdentidad.ts.
 */
export const revisarIdentidad = onCall(async (peticion) => {
  const { uid, personaId, envioId, ...datos } = leerDatos(peticion, esquema);
  const db = getFirestore();
  const ref = db.doc(`identity/${personaId}`);
  const refPerfil = db.doc(`users/${personaId}`);
  const aprueba = datos.decision === 'aprobar';
  const status = aprueba ? 'APPROVED' : 'REJECTED';
  const motivoRevision = datos.decision === 'rechazar' ? datos.motivo : null;

  await db.runTransaction(async (transaccion) => {
    const [docAdmin, docIdentidad, docPerfil] = await transaccion.getAll(
      db.doc(`admins/${uid}`),
      ref,
      refPerfil,
    );
    if (!docAdmin?.exists) {
      throw new HttpsError('permission-denied', 'Solo la administración puede revisar identidades.');
    }
    const actual = docIdentidad?.data();
    const perfil = docPerfil?.data();
    if (!actual || !perfil) {
      throw new HttpsError('failed-precondition', 'Estos documentos ya no existen.');
    }
    if (actual.envioId !== envioId) {
      throw new HttpsError(
        'failed-precondition',
        'La persona envió documentos nuevos. Revísalos antes de decidir.',
      );
    }
    // Repetir la petición no es un error: ya quedó como se pidió.
    if (actual.status === status && actual.motivoRevision === motivoRevision) return;
    if (actual.status !== 'PENDING' && !(actual.status === 'APPROVED' && !aprueba)) {
      throw new HttpsError('failed-precondition', 'Estos documentos ya se revisaron.');
    }
    if (datos.decision === 'aprobar') {
      if (perfil.nombre !== datos.nombre) {
        throw new HttpsError(
          'failed-precondition',
          'La persona cambió su nombre mientras la revisabas. Compáralo de nuevo con el carnet.',
        );
      }
      // Un RUT verifica una sola cuenta.
      const { docs } = await transaccion.get(
        db.collection('identity').where('rut', '==', actual.rut).where('status', '==', 'APPROVED'),
      );
      if (docs.length > 0) {
        throw new HttpsError(
          'failed-precondition',
          'Ya hay otra cuenta verificada con este RUT. Recházala si es la misma persona.',
        );
      }
    }
    transaccion.update(ref, {
      status,
      motivoRevision,
      revisadoPor: uid,
      revisadoEn: FieldValue.serverTimestamp(),
    });
    transaccion.update(refPerfil, { verified: aprueba });
  });
  return { ok: true };
});
