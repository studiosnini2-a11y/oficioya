import type { Pagina } from '../publicaciones/tipos.ts';

/** Las tres fotos que se piden. También en functions/src/identidad.ts. */
export const DOCUMENTOS = ['frente', 'reverso', 'selfie'] as const;
export type Documento = (typeof DOCUMENTOS)[number];

export const NOMBRE_DOCUMENTO: Record<Documento, string> = {
  frente: 'Carnet por delante',
  reverso: 'Carnet por detrás',
  selfie: 'Selfie',
};

export type EstadoIdentidad = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Identidad {
  /** Es el uid de la persona: tiene una sola verificación. */
  id: string;
  /** Cambia con cada envío: así no se aprueba algo distinto de lo leído. */
  envioId: string;
  nombre: string;
  /** Sin puntos, por ejemplo "12345678-5". */
  rut: string;
  status: EstadoIdentidad;
  /** Por qué se rechazó o se quitó la verificación. */
  motivoRevision: string | null;
  enviadoEn: Date;
}

export interface DatosIdentidad {
  rut: string;
  fotos: Record<Documento, Blob>;
}

export type DecisionIdentidad =
  | { decision: 'aprobar' }
  | { decision: 'rechazar'; motivo: string };

/** Todo lo que cambia algo lo hace el servidor, que revisa quién lo pide. */
export interface ServicioIdentidad {
  /** Se pide al abrir el formulario: así, reintentar no envía dos veces. */
  nuevoId(): string;
  leer(uid: string): Promise<Identidad | null>;
  enviar(envioId: string, datos: DatosIdentidad): Promise<void>;

  /** Estas tres son solo para la administración. */
  listar(estado: EstadoIdentidad): Promise<Pagina<Identidad>>;
  /** Solo mientras está en revisión: después, las fotos se borran. */
  verDocumento(identidad: Identidad, documento: Documento): Promise<Blob>;
  revisar(identidad: Identidad, decision: DecisionIdentidad): Promise<void>;
}
