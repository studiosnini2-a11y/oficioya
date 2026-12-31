import { createContext, use } from 'react';
import { useSesion } from '../cuentas/contexto.ts';
import { rolEn, sinLeer, type Rol } from './partes.ts';
import type { Chat } from './tipos.ts';
import type { EstadoEscucha } from './useEscucha.ts';

export interface MisChats {
  estado: EstadoEscucha<Chat[]>;
  /** Hay chats más antiguos que no se han pedido. */
  hayMas: boolean;
  verMas: () => void;
  reintentar: () => void;
}

export const ContextoChats = createContext<MisChats | null>(null);

export function useMisChats(): MisChats {
  const chats = use(ContextoChats);
  if (!chats) throw new Error('useMisChats necesita un ProveedorChats');
  return chats;
}

/** Cuántos chats tienen mensajes nuevos cuando la persona actúa en ese rol. */
export function useChatsSinLeer(rol: Rol): number {
  const { estado } = useMisChats();
  const { estado: sesion } = useSesion();
  if (estado.tipo !== 'lista' || sesion.tipo !== 'activa') return 0;
  const { uid } = sesion.usuario;
  return estado.datos.filter((chat) => rolEn(chat, uid) === rol && sinLeer(chat, uid) > 0).length;
}
