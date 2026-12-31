import { createContext, use } from 'react';
import type { ServicioCalificaciones } from '../calificaciones/tipos.ts';
import type { ServicioChats } from '../chats/tipos.ts';
import type { ServicioFotos } from '../fotos/servicioFotos.ts';
import type { ServicioIdentidad } from '../identidad/tipos.ts';
import type { ServicioOfertas } from '../ofertas/tipos.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';
import type { ServicioReclamos } from '../reclamos/tipos.ts';

/** Lo que las pantallas usan de Firebase, además de la sesión. */
export interface Servicios {
  calificaciones: ServicioCalificaciones;
  chats: ServicioChats;
  fotos: ServicioFotos;
  identidad: ServicioIdentidad;
  ofertas: ServicioOfertas;
  publicaciones: ServicioPublicaciones;
  reclamos: ServicioReclamos;
}

export const ContextoServicios = createContext<Servicios | null>(null);

export function useServicios(): Servicios {
  const servicios = use(ContextoServicios);
  if (!servicios) throw new Error('useServicios necesita un ContextoServicios');
  return servicios;
}
