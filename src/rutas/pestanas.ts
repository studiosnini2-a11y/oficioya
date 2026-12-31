import {
  Briefcase,
  ClipboardCheck,
  ClipboardList,
  MessageSquare,
  Search,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { Rol } from '../chats/partes.ts';

export interface Pestana {
  ruta: string;
  etiqueta: string;
  icono: LucideIcon;
  /** Muestra cuántos chats sin leer tiene la persona en ese rol. */
  sinLeerComo?: Rol;
}

export const PESTANAS_TRABAJAR: Pestana[] = [
  { ruta: '/trabajar/ofertas', etiqueta: 'Ofertas', icono: Briefcase },
  { ruta: '/trabajar/trabajos', etiqueta: 'Trabajos', icono: ClipboardCheck },
  { ruta: '/trabajar/oficio', etiqueta: 'Oficio', icono: Wrench },
  { ruta: '/trabajar/chats', etiqueta: 'Chats', icono: MessageSquare, sinLeerComo: 'trabajador' },
];

export const PESTANAS_CONTRATAR: Pestana[] = [
  { ruta: '/contratar/buscar', etiqueta: 'Buscar', icono: Search },
  { ruta: '/contratar/trabajos', etiqueta: 'Mis trabajos', icono: ClipboardList },
  { ruta: '/contratar/chats', etiqueta: 'Chats', icono: MessageSquare, sinLeerComo: 'empleador' },
];
