import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { enFecha, enPesos } from './textos.ts';

const UN_ANIO = 366 * 86_400_000;

/** Estos límites se repiten en src/publicaciones/esquemas.ts y firestore.rules. */
export const montoValido = z.number().int().min(5_000).max(10_000_000);

/** La fecha viaja en milisegundos. leerFecha revisa que no haya pasado. */
export const camposOferta = { monto: montoValido, fecha: z.number().int() };

/** Toda oferta lleva una fecha acordada, que aún no pasa y no es de otro año por error. */
export function leerFecha(milisegundos: number): Timestamp {
  const falta = milisegundos - Date.now();
  if (falta <= 0) {
    throw new HttpsError('failed-precondition', 'Elige una fecha y hora que no haya pasado.');
  }
  if (falta > UN_ANIO) {
    throw new HttpsError('failed-precondition', 'Elige una fecha dentro de un año.');
  }
  return Timestamp.fromMillis(milisegundos);
}

/** Mientras no se acepte una oferta, el trabajo está en uno de estos estados. */
export const estaPorAcordar = (estadoTrabajo: unknown) =>
  estadoTrabajo === 'OPEN' || estadoTrabajo === 'DIRECT_OFFER';

/** Aún no es público: falta que la administración lo apruebe o que su dueño lo corrija. */
export const estaEnRevision = (estadoTrabajo: unknown) =>
  estadoTrabajo === 'PENDING_REVIEW' || estadoTrabajo === 'REJECTED';

export const EN_REVISION =
  'La publicación está en revisión. Podrán seguir cuando la administración la apruebe.';

/** La persona postuló o la contactaron directo, y sigue disponible. */
export const estaDisponible = (postulacion: unknown) =>
  postulacion === 'APPLIED' || postulacion === 'INVITED';

/** El ID cambia con cada oferta: así se sabe cuál vio quien la responde. */
export const crearOferta = (monto: number, fecha: Timestamp) => ({
  id: getFirestore().collection('chats').doc().id,
  monto,
  fecha,
  estado: 'SENT',
});

export const textoOferta = (monto: number, fecha: Timestamp) =>
  `Oferta: ${enPesos(monto)} para el ${enFecha(fecha.toDate())}`;
