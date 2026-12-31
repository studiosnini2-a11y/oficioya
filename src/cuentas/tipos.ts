/** Persona con sesión iniciada. Se identifica siempre por su uid. */
export interface Usuario {
  uid: string;
  correo: string | null;
  /** Nombre que entrega Google. Solo se ofrece como sugerencia editable. */
  nombreSugerido: string | null;
}

/** Lo que la persona escribe en el formulario. */
export interface DatosPerfil {
  /** Lo ve cualquiera en lo que publique; el perfil, solo quien tiene sesión. */
  nombre: string;
  comuna: string;
  /** Privado: se guarda aparte y solo lo lee su dueño. */
  telefono: string | null;
}

export interface Perfil extends DatosPerfil {
  /** ID de su foto en Storage. */
  foto: string | null;
  /** La administración aprobó su identidad. Lo cambia solo el servidor. */
  verificada: boolean;
}

export type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'invitado' }
  | { tipo: 'sinPerfil'; usuario: Usuario }
  | { tipo: 'activa'; usuario: Usuario; perfil: Perfil }
  | { tipo: 'error' };

/** Todo lo que la app necesita de Firebase para manejar cuentas. */
export interface ServicioCuentas {
  /** Avisa al iniciar y en cada cambio de sesión. Devuelve cómo dejar de escuchar. */
  observarUsuario(alCambiar: (usuario: Usuario | null) => void): () => void;
  registrar(correo: string, clave: string): Promise<void>;
  ingresar(correo: string, clave: string): Promise<void>;
  ingresarConGoogle(): Promise<void>;
  enviarRecuperacion(correo: string): Promise<void>;
  cerrarSesion(): Promise<void>;
  /** null si la cuenta existe pero aún no completa su perfil. */
  leerPerfil(uid: string): Promise<Perfil | null>;
  /** Avisa cuando aprueban o quitan la verificación. Devuelve cómo dejar de escuchar. */
  observarVerificacion(uid: string, alCambiar: (verificada: boolean) => void): () => void;
  /** Termina solo cuando el servidor confirmó los datos. */
  guardarPerfil(uid: string, datos: DatosPerfil): Promise<void>;
  /** Con null quita la foto. Devuelve el ID de la foto guardada. */
  guardarFoto(uid: string, foto: Blob | null): Promise<string | null>;
}
