import type { Oficio, Trabajo } from '../publicaciones/tipos.ts';

/** Carpetas de Storage. Deben coincidir con storage.rules y con functions/src. */
export const carpetaPerfil = (uid: string) => `perfiles/${uid}`;
export const carpetaTrabajo = ({ clientId, id }: Pick<Trabajo, 'clientId' | 'id'>) =>
  `trabajos/${clientId}/${id}`;
/** Cada participante guarda sus fotos en su propia carpeta dentro del chat. */
export const carpetaChat = ({ chatId, autorId }: { chatId: string; autorId: string }) =>
  `chats/${chatId}/${autorId}`;
export const carpetaOficio = ({ workerId, id }: Pick<Oficio, 'workerId' | 'id'>) =>
  `oficios/${workerId}/${id}`;
