import { createContext, use } from 'react';
import type { ServicioChats } from '../chats/tipos.ts';
import type { ServicioFotos } from '../fotos/servicioFotos.ts';
import type { ServicioOfertas } from '../ofertas/tipos.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';

/** Lo que las pantallas usan de Firebase, además de la sesión. */
export interface Servicios {
  chats: ServicioChats;
  fotos: ServicioFotos;
  ofertas: ServicioOfertas;
  publicaciones: ServicioPublicaciones;
}

export const ContextoServicios = createContext<Servicios | null>(null);

export function useServicios(): Servicios {
  const servicios = use(ContextoServicios);
  if (!servicios) throw new Error('useServicios necesita un ContextoServicios');
  return servicios;
}
