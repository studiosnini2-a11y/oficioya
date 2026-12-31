import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';

/** ID que genera Firestore: trabajos, oficios, ofertas y fotos. */
export const idFirestore = z.string().regex(/^[A-Za-z0-9]{20}$/);
/** ID de una persona. Forma parte de rutas: por eso no admite "/". */
export const idPersona = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

/** Exige sesión y datos con el formato correcto. */
export function leerDatos<T extends object>(
  { auth, data }: CallableRequest,
  esquema: z.ZodType<T>,
): T & { uid: string } {
  if (!auth) throw new HttpsError('unauthenticated', 'Falta iniciar sesión.');
  const lectura = esquema.safeParse(data);
  if (!lectura.success) throw new HttpsError('invalid-argument', 'Los datos no son válidos.');
  return { ...lectura.data, uid: auth.uid };
}

const soloTrabajo = z.object({ trabajoId: idFirestore });

/** Para las acciones que solo necesitan saber de qué trabajo se trata. */
export const leerPeticion = (peticion: CallableRequest) => leerDatos(peticion, soloTrabajo);
