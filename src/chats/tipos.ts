import type { Oferta } from '../ofertas/tipos.ts';

export interface Chat {
  id: string;
  jobId: string;
  clientId: string;
  clientNombre: string;
  clientFoto: string | null;
  workerId: string;
  workerNombre: string;
  workerFoto: string | null;
  /** Título del trabajo. */
  titulo: string;
  trabajoEstado: string;
  /** INVITED: la contactaron directo. NOT_SELECTED: el trabajo lo tomó otra persona. */
  postulacion: 'APPLIED' | 'INVITED' | 'ACCEPTED' | 'WITHDRAWN' | 'NOT_SELECTED';
  /** La última oferta. null si aún no hay. */
  oferta: Oferta | null;
  /** Quiénes ya marcaron el trabajo como realizado, por su uid. */
  realizadoPor: string[];
  /** Quiénes ya calificaron a la otra persona, por su uid. */
  calificadoPor: string[];
  /** Quiénes pueden calificar, por su uid, si lo decidió la administración. null si no hubo decisión. */
  puedenCalificar: string[] | null;
  /** Quién canceló el trabajo después de aceptado. */
  canceladoPor: string | null;
  /** Tuvo o tiene un reclamo: hay uno solo por trabajo. */
  conReclamo: boolean;
  ultimo: { autorId: string; texto: string; conFoto: boolean };
  ultimoEn: Date;
  /** Mensajes sin leer de cada participante, por su uid. */
  noLeidos: Record<string, number>;
}

export interface Mensaje {
  id: string;
  autorId: string;
  /** Los avisos los escribe el servidor, por ejemplo "Postulación retirada.". */
  tipo: 'mensaje' | 'aviso';
  texto: string;
  /** ID de la foto en Storage. */
  foto: string | null;
  creadoEn: Date;
}

export interface MensajeNuevo {
  /** Se pide antes de enviar: así, reintentar no lo manda dos veces. */
  id: string;
  texto: string;
  foto: string | null;
}

/** Recibe los datos al conectarse y en cada cambio. */
export interface Oyente<T> {
  alRecibir: (datos: T) => void;
  alFallar: (error: unknown) => void;
}

type DejarDeEscuchar = () => void;

export interface ServicioChats {
  /** Lo hace el servidor. Devuelve el ID del chat; si ya existía, el mismo. */
  postular(trabajoId: string): Promise<string>;
  retirarPostulacion(trabajoId: string): Promise<void>;

  /** Los más recientes primero, hasta el límite. */
  escucharMisChats(uid: string, limite: number, oyente: Oyente<Chat[]>): DejarDeEscuchar;
  escucharChat(id: string, oyente: Oyente<Chat>): DejarDeEscuchar;
  /** Los últimos mensajes, del más antiguo al más nuevo. */
  escucharMensajes(chatId: string, limite: number, oyente: Oyente<Mensaje[]>): DejarDeEscuchar;

  nuevoId(): string;
  /** Devuelve el ID de la foto. */
  subirFoto(chatId: string, uid: string, foto: Blob): Promise<string>;
  /** Termina solo cuando el servidor guardó el mensaje. */
  enviar(chat: Chat, uid: string, mensaje: MensajeNuevo): Promise<void>;
  marcarLeido(chatId: string, uid: string): Promise<void>;
}
