import {
  FieldValue,
  getFirestore,
  type DocumentReference,
  type Transaction,
} from 'firebase-admin/firestore';

/** Un solo chat por trabajo y trabajador: por eso su ID es fijo. */
export const refChat = (trabajoId: string, workerId: string) =>
  getFirestore().doc(`chats/${trabajoId}_${workerId}`);

export const refPostulacion = (trabajoId: string, workerId: string) =>
  getFirestore().doc(`jobs/${trabajoId}/proposals/${workerId}`);

interface Aviso {
  autorId: string;
  paraId: string;
  texto: string;
  /** Cuántos mensajes tenía sin leer quien recibe el aviso. */
  sinLeer: number;
}

/**
 * Guarda un aviso como mensaje del chat y devuelve los datos que hay que
 * escribir en el chat, para que ambas cosas queden en la misma transacción.
 */
export function guardarAviso(transaccion: Transaction, chat: DocumentReference, aviso: Aviso) {
  const { autorId, paraId, texto, sinLeer } = aviso;
  const mensaje = chat.collection('messages').doc();
  transaccion.create(mensaje, {
    autorId,
    tipo: 'aviso',
    texto,
    foto: null,
    creadoEn: FieldValue.serverTimestamp(),
  });
  return {
    ultimo: { id: mensaje.id, autorId, texto, conFoto: false },
    ultimoEn: FieldValue.serverTimestamp(),
    noLeidos: { [paraId]: sinLeer + 1 },
  };
}
