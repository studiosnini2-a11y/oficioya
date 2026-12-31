import type { Oficio, Trabajo } from '../publicaciones/tipos.ts';

/** Carpetas de Storage. Deben coincidir con storage.rules y con functions/src. */
export const carpetaPerfil = (uid: string) => `perfiles/${uid}`;
export const carpetaTrabajo = ({ clientId, id }: Pick<Trabajo, 'clientId' | 'id'>) =>
  `trabajos/${clientId}/${id}`;
export const carpetaOficio = ({ workerId, id }: Pick<Oficio, 'workerId' | 'id'>) =>
  `oficios/${workerId}/${id}`;
