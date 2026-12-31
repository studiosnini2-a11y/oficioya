export interface DatosPublicacion {
  titulo: string;
  descripcion: string;
  categoria: string;
  comuna: string;
  /** Pesos chilenos, sin decimales. */
  monto: number;
}

export interface DatosTrabajo extends DatosPublicacion {
  /** null significa "a convenir". */
  fecha: Date | null;
}

/** Al contratar directo, la fecha se acuerda desde el principio. */
export interface DatosContratacion extends DatosPublicacion {
  fecha: Date;
}

export type DatosOficio = DatosPublicacion;

/** Por estos estados pasa todo lo que se publica. OPEN es lo único público. */
export type EstadoRevision = 'PENDING_REVIEW' | 'OPEN' | 'REJECTED' | 'TAKEN_DOWN';

export interface Revisable {
  /** Por qué se rechazó o se dio de baja. Al editarla se conserva hasta la nueva decisión. */
  motivoRevision: string | null;
  /** Última edición de su dueño. Sirve para no aprobar algo distinto de lo leído. */
  actualizadoEn: Date;
}

export interface Trabajo extends DatosTrabajo, Revisable {
  id: string;
  clientId: string;
  nombre: string;
  /** IDs de las fotos en Storage. */
  fotos: string[];
  status: EstadoRevision | 'DIRECT_OFFER' | 'IN_PROGRESS' | 'DISPUTED' | 'COMPLETED' | 'CANCELLED';
  /** null mientras nadie lo tome. */
  workerId: string | null;
  /** Lo que se aceptó en la oferta, que puede ser distinto de lo publicado. */
  acuerdo: { monto: number; fecha: Date } | null;
}

export interface Oficio extends DatosOficio, Revisable {
  id: string;
  workerId: string;
  nombre: string;
  /** ID de la foto de perfil de quien ofrece el oficio. */
  foto: string | null;
  fotos: string[];
  status: EstadoRevision;
}

export interface Filtro {
  categoria: string | null;
  comuna: string | null;
}

export interface Pagina<T> {
  items: T[];
  /** Pide la página siguiente. null si no hay más. */
  siguiente: (() => Promise<Pagina<T>>) | null;
}

export type TipoPublicacion = 'trabajo' | 'oficio';

/** Al aprobar o rechazar se indica qué versión se leyó. */
export type Decision =
  | { decision: 'aprobar'; leida: Date }
  | { decision: 'rechazar'; leida: Date; motivo: string }
  | { decision: 'darDeBaja'; motivo: string };

/** Una foto ya guardada (su ID) o una nueva por subir. */
export type FotoPorGuardar = string | Blob;

export interface ServicioPublicaciones {
  /** Se pide al abrir el formulario: así, reintentar no publica dos veces. */
  nuevoId(): string;

  buscarTrabajos(filtro: Filtro): Promise<Pagina<Trabajo>>;
  misTrabajos(uid: string): Promise<Pagina<Trabajo>>;
  leerTrabajo(id: string): Promise<Trabajo | null>;
  guardarTrabajo(uid: string, id: string, datos: DatosTrabajo, fotos: FotoPorGuardar[]): Promise<void>;
  /** Lo hace el servidor: el navegador no cambia estados. */
  cancelarTrabajo(id: string): Promise<void>;
  /** Lo hace el servidor. Devuelve el ID del chat, ya con la oferta enviada. */
  contratarDirecto(
    uid: string,
    trabajoId: string,
    oficioId: string,
    datos: DatosContratacion,
    fotos: FotoPorGuardar[],
  ): Promise<string>;

  buscarOficios(filtro: Filtro): Promise<Pagina<Oficio>>;
  misOficios(uid: string): Promise<Pagina<Oficio>>;
  leerOficio(id: string): Promise<Oficio | null>;
  guardarOficio(uid: string, id: string, datos: DatosOficio, fotos: FotoPorGuardar[]): Promise<void>;
  borrarOficio(id: string): Promise<void>;

  /** Estas tres son solo para la administración: lo revisan las reglas y el servidor. */
  trabajosPorEstado(estado: EstadoRevision): Promise<Pagina<Trabajo>>;
  oficiosPorEstado(estado: EstadoRevision): Promise<Pagina<Oficio>>;
  revisar(tipo: TipoPublicacion, id: string, decision: Decision): Promise<void>;
}
