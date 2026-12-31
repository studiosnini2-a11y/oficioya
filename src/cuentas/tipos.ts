/** Persona con sesión iniciada. Se identifica siempre por su uid. */
export interface Usuario {
  uid: string;
  correo: string | null;
  /** Nombre que entrega Google. Solo se ofrece como sugerencia editable. */
  nombreSugerido: string | null;
}

export interface Perfil {
  /** Lo ven otras personas con sesión. */
  nombre: string;
  comuna: string;
  /** Privado: se guarda aparte y solo lo lee su dueño. */
  telefono: string | null;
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
  /** Termina solo cuando el servidor confirmó los datos. */
  guardarPerfil(uid: string, perfil: Perfil): Promise<void>;
}
