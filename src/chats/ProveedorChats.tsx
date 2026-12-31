import { useState, type ReactNode } from 'react';
import { useSesion } from '../cuentas/contexto.ts';
import { useServicios } from '../servicios/contexto.ts';
import { ContextoChats, type MisChats } from './contexto.ts';
import type { Chat } from './tipos.ts';
import { useEscucha } from './useEscucha.ts';

const POR_PAGINA = 50;

const SIN_CHATS: MisChats = {
  estado: { tipo: 'lista', datos: [] },
  hayMas: false,
  verMas: () => {},
  reintentar: () => {},
};

/** Escucha una sola vez los chats de la persona, para toda la app. */
export function ProveedorChats({ children }: { children: ReactNode }) {
  const { estado } = useSesion();
  if (estado.tipo !== 'activa') {
    return <ContextoChats value={SIN_CHATS}>{children}</ContextoChats>;
  }
  const { uid } = estado.usuario;
  return (
    <ConCuenta key={uid} uid={uid}>
      {children}
    </ConCuenta>
  );
}

function ConCuenta({ uid, children }: { uid: string; children: ReactNode }) {
  const { chats } = useServicios();
  const [limite, setLimite] = useState(POR_PAGINA);
  const { estado, reintentar } = useEscucha<Chat[]>(uid, limite, (oyente) =>
    chats.escucharMisChats(uid, limite, oyente),
  );
  const misChats: MisChats = {
    estado,
    hayMas: estado.tipo === 'lista' && estado.datos.length >= limite,
    verMas: () => setLimite((n) => n + POR_PAGINA),
    reintentar,
  };
  return <ContextoChats value={misChats}>{children}</ContextoChats>;
}
