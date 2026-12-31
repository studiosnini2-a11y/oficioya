import type { DocumentData } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

/** Las tres fotos que se piden. También en src/identidad/tipos.ts. */
export const DOCUMENTOS = ['frente', 'reverso', 'selfie'] as const;

/** Cada envío tiene su propia carpeta: borrar uno no toca el siguiente. */
export const carpetaIdentidad = (uid: string, envioId: string) => `identidades/${uid}/${envioId}`;

/** Quien pide la acción tiene que estar verificado. Lo guarda solo revisarIdentidad.ts. */
export function exigirIdentidad(perfil: DocumentData | undefined, accion: string) {
  if (perfil?.verified === true) return;
  throw new HttpsError(
    'failed-precondition',
    `Verifica tu identidad antes de ${accion}. Hazlo en Mi cuenta.`,
  );
}

/** La otra persona también: pudo publicar antes de que se exigiera, o perder la verificación. */
export function exigirOtraIdentidad(perfil: DocumentData | undefined) {
  if (perfil?.verified === true) return;
  throw new HttpsError('failed-precondition', 'La otra persona aún no verifica su identidad.');
}
