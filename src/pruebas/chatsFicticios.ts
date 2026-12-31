import type { Chat, Mensaje, ServicioChats } from '../chats/tipos.ts';

/** Ana publicó el trabajo y Beto postuló. */
export const CHAT: Chat = {
  id: 'trabajo-de-ana_beto',
  jobId: 'trabajo-de-ana',
  clientId: 'ana',
  clientNombre: 'Ana Ficticia',
  clientFoto: null,
  workerId: 'beto',
  workerNombre: 'Beto Ficticio',
  workerFoto: null,
  titulo: 'Reparar enchufe',
  trabajoEstado: 'OPEN',
  postulacion: 'APPLIED',
  oferta: null,
  realizadoPor: [],
  calificadoPor: [],
  puedenCalificar: null,
  canceladoPor: null,
  conReclamo: false,
  ultimo: { autorId: 'beto', texto: '¿Puedo ir mañana?', conFoto: false },
  ultimoEn: new Date('2026-12-30T15:00:00Z'),
  noLeidos: { ana: 0, beto: 0 },
};

export const MENSAJE: Mensaje = {
  id: 'mensaje-1',
  autorId: 'beto',
  tipo: 'mensaje',
  texto: '¿Puedo ir mañana?',
  foto: null,
  creadoEn: new Date('2026-12-30T15:00:00Z'),
};

/** Chats en memoria para probar pantallas sin Firebase. */
export function crearChatsFicticios(cambios: Partial<ServicioChats> = {}): ServicioChats {
  return {
    postular: async () => CHAT.id,
    retirarPostulacion: async () => {},
    escucharMisChats(_uid, _limite, { alRecibir }) {
      alRecibir([]);
      return () => {};
    },
    escucharChat(_id, { alRecibir }) {
      alRecibir(CHAT);
      return () => {};
    },
    escucharMensajes(_id, _limite, { alRecibir }) {
      alRecibir([MENSAJE]);
      return () => {};
    },
    nuevoId: () => 'id-nuevo',
    subirFoto: async () => 'foto-nueva',
    enviar: async () => {},
    marcarLeido: async () => {},
    ...cambios,
  };
}
