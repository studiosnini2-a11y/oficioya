import { useEffect } from 'react';
import { useServicios } from '../servicios/contexto.ts';
import { sinLeer } from './partes.ts';
import type { Chat } from './tipos.ts';

/** Marca el chat como leído solo si los mensajes se cargaron y la pantalla está a la vista. */
export function useMarcarLeido(chat: Chat, uid: string, cargados: boolean) {
  const { chats } = useServicios();
  const { id } = chat;
  const pendientes = sinLeer(chat, uid);

  useEffect(() => {
    if (!cargados || pendientes === 0) return;
    const marcar = () => {
      if (document.visibilityState !== 'visible') return;
      // Si falla, el chat sigue como no leído, que es lo correcto.
      chats.marcarLeido(id, uid).catch((error: unknown) => console.error(error));
    };
    marcar();
    document.addEventListener('visibilitychange', marcar);
    return () => document.removeEventListener('visibilitychange', marcar);
  }, [chats, id, uid, cargados, pendientes]);
}
