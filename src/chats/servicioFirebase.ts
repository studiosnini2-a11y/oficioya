import {
  collection,
  doc,
  FieldPath,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentReference,
  type DocumentSnapshot,
  type FirestoreError,
  type Query,
  type QuerySnapshot,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { z } from 'zod';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import { carpetaChat } from '../fotos/rutas.ts';
import type { AlmacenFotos } from '../fotos/servicioFotos.ts';
import { otraPersona } from './partes.ts';
import type { Oyente, ServicioChats } from './tipos.ts';

const ESPERA_CONEXION = 10_000;

const fecha = z.instanceof(Timestamp).transform((valor) => valor.toDate());

const documentoChat = z.object({
  jobId: z.string(),
  clientId: z.string(),
  clientNombre: z.string(),
  clientFoto: z.string().nullable(),
  workerId: z.string(),
  workerNombre: z.string(),
  workerFoto: z.string().nullable(),
  titulo: z.string(),
  trabajoEstado: z.string(),
  postulacion: z.enum(['APPLIED', 'INVITED', 'ACCEPTED', 'WITHDRAWN', 'NOT_SELECTED']),
  // Los chats de la etapa 3 no traen estos dos campos.
  oferta: z
    .object({
      id: z.string(),
      monto: z.number(),
      fecha,
      estado: z.enum(['SENT', 'ACCEPTED', 'REJECTED']),
    })
    .nullable()
    .default(null),
  realizadoPor: z.array(z.string()).default([]),
  // Estos los agrega el servidor recién cuando ocurren.
  calificadoPor: z.array(z.string()).default([]),
  puedenCalificar: z.array(z.string()).nullable().default(null),
  canceladoPor: z.string().nullable().default(null),
  conReclamo: z.boolean().default(false),
  ultimo: z.object({ autorId: z.string(), texto: z.string(), conFoto: z.boolean() }),
  ultimoEn: fecha,
  noLeidos: z.record(z.string(), z.number()),
});

const documentoMensaje = z.object({
  autorId: z.string(),
  tipo: z.enum(['mensaje', 'aviso']),
  texto: z.string(),
  foto: z.string().nullable(),
  creadoEn: fecha,
});

/**
 * Entrega solo datos confirmados por el servidor. Firestore, sin internet,
 * responde con lo que tiene en memoria y parecería que no hay mensajes.
 */
function crearReceptor<S extends DocumentSnapshot | QuerySnapshot, T>(
  convertir: (foto: S) => T,
  { alRecibir, alFallar }: Oyente<T>,
) {
  let confirmado = false;
  const reloj = setTimeout(() => alFallar({ code: 'unavailable' }), ESPERA_CONEXION);
  return {
    siguiente(foto: S) {
      if (!confirmado && foto.metadata.fromCache) return;
      confirmado = true;
      clearTimeout(reloj);
      try {
        alRecibir(convertir(foto));
      } catch (error) {
        alFallar(error);
      }
    },
    error(error: FirestoreError) {
      clearTimeout(reloj);
      alFallar(error);
    },
    detener: () => clearTimeout(reloj),
  };
}

const CON_ORIGEN = { includeMetadataChanges: true };

function escucharDocumento<T>(
  ref: DocumentReference,
  convertir: (foto: DocumentSnapshot) => T,
  oyente: Oyente<T>,
) {
  const receptor = crearReceptor(convertir, oyente);
  const detener = onSnapshot(ref, CON_ORIGEN, receptor.siguiente, receptor.error);
  return () => {
    receptor.detener();
    detener();
  };
}

function escucharLista<T>(
  consulta: Query,
  convertir: (foto: QuerySnapshot) => T,
  oyente: Oyente<T>,
) {
  const receptor = crearReceptor(convertir, oyente);
  const detener = onSnapshot(consulta, CON_ORIGEN, receptor.siguiente, receptor.error);
  return () => {
    receptor.detener();
    detener();
  };
}

export function crearServicioChats(
  { db, functions }: Pick<ServiciosFirebase, 'db' | 'functions'>,
  almacen: AlmacenFotos,
): ServicioChats {
  const opciones = { timeout: 20_000 };
  const postular = httpsCallable<{ trabajoId: string }, { chatId: string }>(
    functions,
    'postular',
    opciones,
  );
  const retirar = httpsCallable<{ trabajoId: string }, { ok: true }>(
    functions,
    'retirarPostulacion',
    opciones,
  );
  const refChat = (id: string) => doc(db, 'chats', id);
  const mensajes = (chatId: string) => collection(db, 'chats', chatId, 'messages');

  return {
    async postular(trabajoId) {
      return (await postular({ trabajoId })).data.chatId;
    },
    async retirarPostulacion(trabajoId) {
      await retirar({ trabajoId });
    },

    escucharMisChats: (uid, limite, oyente) =>
      escucharLista(
        query(
          collection(db, 'chats'),
          where('participantes', 'array-contains', uid),
          orderBy('ultimoEn', 'desc'),
          limit(limite),
        ),
        ({ docs }) => docs.map((d) => ({ ...documentoChat.parse(d.data()), id: d.id })),
        oyente,
      ),

    escucharChat: (id, oyente) =>
      escucharDocumento(refChat(id), (d) => ({ ...documentoChat.parse(d.data()), id }), oyente),

    escucharMensajes: (chatId, limite, oyente) =>
      escucharLista(
        query(mensajes(chatId), orderBy('creadoEn', 'desc'), limit(limite)),
        ({ docs }) =>
          docs.map((d) => ({ ...documentoMensaje.parse(d.data()), id: d.id })).reverse(),
        oyente,
      ),

    nuevoId: () => doc(collection(db, 'chats')).id,

    subirFoto: (chatId, uid, foto) => almacen.subir(carpetaChat({ chatId, autorId: uid }), foto),

    // El mensaje y el resumen del chat se guardan juntos: lo exigen las reglas.
    // La transacción falla sin internet en vez de quedar esperando.
    async enviar(chat, uid, { id, texto, foto }) {
      const refMensaje = doc(mensajes(chat.id), id);
      await runTransaction(db, async (transaccion) => {
        // Un intento anterior pudo guardarse aunque la respuesta no llegara.
        if ((await transaccion.get(refMensaje)).exists()) return;
        transaccion.set(refMensaje, {
          autorId: uid,
          tipo: 'mensaje',
          texto,
          foto,
          creadoEn: serverTimestamp(),
        });
        transaccion.update(
          refChat(chat.id),
          'ultimo',
          { id, autorId: uid, texto, conFoto: foto !== null },
          'ultimoEn',
          serverTimestamp(),
          new FieldPath('noLeidos', otraPersona(chat, uid).uid),
          increment(1),
        );
      });
    },

    marcarLeido: (chatId, uid) => updateDoc(refChat(chatId), new FieldPath('noLeidos', uid), 0),
  };
}
