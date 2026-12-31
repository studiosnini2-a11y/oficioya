import { createContext, use } from 'react';
import type { EstadoSesion, Perfil, ServicioCuentas } from './tipos.ts';

export interface Sesion {
  estado: EstadoSesion;
  /** La persona eligió mirar sin cuenta. */
  eligioMirar: boolean;
  mirarComoInvitado: () => void;
  reintentar: () => void;
  guardarPerfil: (perfil: Perfil) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  acceso: Pick<
    ServicioCuentas,
    'registrar' | 'ingresar' | 'ingresarConGoogle' | 'enviarRecuperacion'
  >;
}

export const ContextoSesion = createContext<Sesion | null>(null);

export function useSesion(): Sesion {
  const sesion = use(ContextoSesion);
  if (!sesion) throw new Error('useSesion necesita un ProveedorSesion');
  return sesion;
}
