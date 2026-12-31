import type { Chat } from './tipos.ts';

export type Rol = 'empleador' | 'trabajador';

export const NOMBRE_ROL: Record<Rol, string> = {
  empleador: 'Empleador',
  trabajador: 'Trabajador',
};

/** El rol sale solo de comparar IDs, nunca del nombre ni del estado del chat. */
export function rolEn(chat: Chat, uid: string): Rol {
  if (chat.clientId === uid) return 'empleador';
  if (chat.workerId === uid) return 'trabajador';
  throw new Error('La persona no participa en este chat');
}

export function otraPersona(chat: Chat, uid: string) {
  return rolEn(chat, uid) === 'empleador'
    ? {
        uid: chat.workerId,
        nombre: chat.workerNombre,
        foto: chat.workerFoto,
        rol: 'trabajador' as const,
      }
    : {
        uid: chat.clientId,
        nombre: chat.clientNombre,
        foto: chat.clientFoto,
        rol: 'empleador' as const,
      };
}

export const sinLeer = (chat: Chat, uid: string) => chat.noLeidos[uid] ?? 0;

/** Por qué no se puede escribir. null si el chat está abierto. */
export function motivoCierre(chat: Chat): string | null {
  if (chat.trabajoEstado === 'CANCELLED') return 'Trabajo cancelado';
  if (chat.trabajoEstado === 'TAKEN_DOWN') return 'Publicación dada de baja';
  if (chat.postulacion === 'WITHDRAWN') return 'Postulación retirada';
  if (chat.postulacion === 'NOT_SELECTED') return 'Trabajo asignado a otra persona';
  return null;
}
