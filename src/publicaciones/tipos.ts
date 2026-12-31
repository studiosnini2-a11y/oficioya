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

export type DatosOficio = DatosPublicacion;

export interface Trabajo extends DatosTrabajo {
  id: string;
  clientId: string;
  nombre: string;
  /** IDs de las fotos en Storage. */
  fotos: string[];
  status: 'OPEN' | 'CANCELLED';
}

export interface Oficio extends DatosOficio {
  id: string;
  workerId: string;
  nombre: string;
  /** ID de la foto de perfil de quien ofrece el oficio. */
  foto: string | null;
  fotos: string[];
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

  buscarOficios(filtro: Filtro): Promise<Pagina<Oficio>>;
  misOficios(uid: string): Promise<Pagina<Oficio>>;
  leerOficio(id: string): Promise<Oficio | null>;
  guardarOficio(uid: string, id: string, datos: DatosOficio, fotos: FotoPorGuardar[]): Promise<void>;
  borrarOficio(id: string): Promise<void>;
}
