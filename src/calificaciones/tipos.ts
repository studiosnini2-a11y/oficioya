import type { Rol } from '../chats/partes.ts';
import type { Pagina } from '../publicaciones/tipos.ts';

/** Lo calcula el servidor. */
export interface Resumen {
  promedio: number;
  cantidad: number;
}

/** Un promedio por rol: ser buen trabajador no dice cómo se es como empleador. */
export type Resumenes = Record<Rol, Resumen | null>;

/** Lo que cualquier persona con sesión ve de otra. */
export interface Persona {
  uid: string;
  nombre: string;
  comuna: string;
  foto: string | null;
  verificada: boolean;
  calificaciones: Resumenes;
}

export interface Calificacion {
  id: string;
  autorId: string;
  autorNombre: string;
  /** El rol que tuvo en ese trabajo la persona calificada. */
  paraRol: Rol;
  categoria: string;
  nota: number;
  /** Puede venir vacío. */
  comentario: string;
  creadoEn: Date;
}

export interface DatosCalificacion {
  nota: number;
  comentario: string;
}

export interface ServicioCalificaciones {
  /** Lo hace el servidor, una sola vez por persona y trabajo. */
  calificar(trabajoId: string, datos: DatosCalificacion): Promise<void>;
  leerPersona(uid: string): Promise<Persona | null>;
  /** Las que recibió, más nuevas primero. */
  recibidas(uid: string): Promise<Pagina<Calificacion>>;
}
