import { FieldValue, getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { carpetaIdentidad, DOCUMENTOS } from './identidad.ts';
import { idFirestore, leerDatos } from './peticion.ts';
import { esRutDePersona, esRutInventado } from './rut.ts';

const TAMANO_MAXIMO = 2 * 1024 * 1024;

/** JPEG en base64. La app achica y convierte cada foto antes de enviarla. */
const foto = z
  .base64()
  .max(Math.ceil(TAMANO_MAXIMO / 3) * 4)
  .transform((texto) => Buffer.from(texto, 'base64'))
  .refine((bytes) => bytes.length > 3 && bytes.readUIntBE(0, 3) === 0xffd8ff);

const esquema = z.object({
  envioId: idFirestore,
  rut: z.string().refine(esRutDePersona).refine(esRutInventado),
  /** Qué texto aceptó la persona. Debe coincidir con src/identidad/consentimiento.ts. */
  consentimiento: z.literal('2026-12-31'),
  fotos: z.object({ frente: foto, reverso: foto, selfie: foto }),
});

/** true si este mismo envío ya se guardó: repetir la petición no es un error. */
function yaSeGuardo(anterior: DocumentData | undefined, envioId: string): boolean {
  if (!anterior) return false;
  if (anterior.status === 'PENDING') {
    if (anterior.envioId === envioId) return true;
    throw new HttpsError('failed-precondition', 'Ya enviaste tus documentos. Están en revisión.');
  }
  if (anterior.status === 'APPROVED') {
    throw new HttpsError('failed-precondition', 'Tu identidad ya está verificada.');
  }
  if (anterior.envioId === envioId) {
    throw new HttpsError('failed-precondition', 'No se pudo enviar. Vuelve a empezar.');
  }
  return false;
}

/**
 * Recibe el RUT y las fotos, y los deja en revisión. Las fotos pasan por aquí, y no
 * directo a Storage, para que el navegador nunca pueda escribir en esa carpeta.
 */
export const enviarIdentidad = onCall(
  { memory: '512MiB', concurrency: 10, timeoutSeconds: 120 },
  async (peticion) => {
    const { uid, envioId, rut, consentimiento, fotos } = leerDatos(peticion, esquema);
    const db = getFirestore();
    const ref = db.doc(`identity/${uid}`);
    if (yaSeGuardo((await ref.get()).data(), envioId)) return { ok: true };

    const bucket = getStorage().bucket();
    const prefix = `${carpetaIdentidad(uid, envioId)}/`;
    try {
      await Promise.all(
        DOCUMENTOS.map((documento) =>
          bucket.file(prefix + documento).save(fotos[documento], {
            resumable: false,
            contentType: 'image/jpeg',
            metadata: { cacheControl: 'private, no-store' },
          }),
        ),
      );
      await db.runTransaction(async (transaccion) => {
        const [docAnterior, docPerfil] = await transaccion.getAll(ref, db.doc(`users/${uid}`));
        if (yaSeGuardo(docAnterior?.data(), envioId)) return;
        const perfil = docPerfil?.data();
        if (!perfil) {
          throw new HttpsError('failed-precondition', 'Completa tu perfil antes de verificarte.');
        }
        const ahora = FieldValue.serverTimestamp();
        transaccion.set(ref, {
          uid,
          envioId,
          nombre: perfil.nombre,
          rut,
          status: 'PENDING',
          motivoRevision: null,
          consentimiento: { version: consentimiento, en: ahora },
          enviadoEn: ahora,
        });
      });
    } catch (error) {
      // Solo si es seguro que no se guardó: así no quedan carnets sueltos.
      if (error instanceof HttpsError) {
        await bucket.deleteFiles({ prefix }).catch((fallo: unknown) => logger.error(fallo));
      }
      throw error;
    }
    return { ok: true };
  },
);
