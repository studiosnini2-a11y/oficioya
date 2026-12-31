import type { Pagina } from '../publicaciones/tipos.ts';

export type Resultado = 'COMPLETED' | 'CANCELLED';

/** Quiénes pueden calificar después de un reclamo. */
export type Califican = 'ambos' | 'empleador' | 'trabajador' | 'ninguno';

export interface Reclamo {
  /** Es el mismo ID del trabajo: hay un solo reclamo por trabajo. */
  id: string;
  chatId: string;
  clientId: string;
  clientNombre: string;
  workerId: string;
  workerNombre: string;
  titulo: string;
  acuerdo: { monto: number; fecha: Date };
  /** Quiénes lo habían marcado como realizado, por su uid. */
  realizadoPor: string[];
  /** Si una parte lo canceló antes del reclamo. */
  canceladoPor: string | null;
  abiertoPor: string;
  motivo: string;
  detalle: string;
  estado: 'OPEN' | 'RESOLVED';
  /** Los reclamos resueltos antes de poder elegir quién califica traen null. */
  resolucion: { resultado: Resultado; califican: Califican | null; explicacion: string } | null;
  creadoEn: Date;
}

export interface DatosReclamo {
  motivo: string;
  detalle: string;
}

export interface DatosResolucion {
  resultado: Resultado;
  califican: Califican;
  explicacion: string;
}

/** Lo que cambia algo lo hace el servidor, que revisa quién lo pide. */
export interface ServicioReclamos {
  /** Para un trabajo ya aceptado que nadie ha marcado como realizado. */
  cancelarEnCurso(trabajoId: string, motivo: string): Promise<void>;
  abrir(trabajoId: string, datos: DatosReclamo): Promise<void>;

  /** Solo decide qué se muestra: cada permiso lo revisan el servidor y las reglas. */
  esAdministracion(uid: string): Promise<boolean>;
  listar(estado: Reclamo['estado']): Promise<Pagina<Reclamo>>;
  leer(id: string): Promise<Reclamo | null>;
  resolver(trabajoId: string, datos: DatosResolucion): Promise<void>;
}
