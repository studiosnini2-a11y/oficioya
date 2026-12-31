import { createContext, use } from 'react';
import type { DatosPerfil, EstadoSesion, ServicioCuentas } from './tipos.ts';

export interface Sesion {
  estado: EstadoSesion;
  /** La persona eligió mirar sin cuenta. */
  eligioMirar: boolean;
  mirarComoInvitado: () => void;
  reintentar: () => void;
  guardarPerfil: (datos: DatosPerfil) => Promise<void>;
  /** Con null quita la foto. */
  cambiarFoto: (foto: Blob | null) => Promise<void>;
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
