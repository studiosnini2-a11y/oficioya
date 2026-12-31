import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

/** Exige sesión y un ID de trabajo con el formato correcto. */
export function leerPeticion({ auth, data }: CallableRequest): { uid: string; trabajoId: string } {
  if (!auth) throw new HttpsError('unauthenticated', 'Falta iniciar sesión.');
  const trabajoId: unknown = data?.trabajoId;
  if (typeof trabajoId !== 'string' || !/^[A-Za-z0-9]{20}$/.test(trabajoId)) {
    throw new HttpsError('invalid-argument', 'El trabajo no es válido.');
  }
  return { uid: auth.uid, trabajoId };
}
