import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const TRABAJO = 'trabajoDeAna00000001';
const CHAT = `chats/${TRABAJO}_beto`;
const ID = 'mensajeNuevo00000001';
const ANTERIOR = 'mensajeAnterior00001';
const FOTO = 'fotoFicticia00000001';

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await crearEntorno('chats');
});
afterAll(() => entorno.cleanup());

const chatCon = (cambios: object = {}) => ({
  jobId: TRABAJO,
  clientId: 'ana',
  clientNombre: 'Ana',
  workerId: 'beto',
  workerNombre: 'Beto',
  participantes: ['ana', 'beto'],
  titulo: 'Reparar enchufe',
  trabajoEstado: 'OPEN',
  postulacion: 'APPLIED',
  ultimo: { id: ANTERIOR, autorId: 'beto', texto: 'Hola', conFoto: false },
  ultimoEn: Timestamp.now(),
  noLeidos: { ana: 1, beto: 2 },
  ...cambios,
});

const preparar = (ruta: string, datos: object) =>
  entorno.withSecurityRulesDisabled((admin) => setDoc(doc(admin.firestore(), ruta), datos));

beforeEach(async () => {
  await entorno.clearFirestore();
  await preparar(CHAT, chatCon());
  await preparar(`${CHAT}/messages/${ANTERIOR}`, {
    autorId: 'beto',
    tipo: 'mensaje',
    texto: 'Hola',
    foto: null,
    creadoEn: Timestamp.now(),
  });
  await preparar(`jobs/${TRABAJO}/proposals/beto`, {
    clientId: 'ana',
    workerId: 'beto',
    status: 'APPLIED',
  });
});

const como = (uid: string) => entorno.authenticatedContext(uid).firestore();
const visita = () => entorno.unauthenticatedContext().firestore();
type Db = ReturnType<typeof visita>;

const mensajeDe = (uid: string) => ({
  autorId: uid,
  tipo: 'mensaje',
  texto: 'Nos vemos',
  foto: null as unknown,
  creadoEn: serverTimestamp() as unknown,
});

/** Envía como la app: mensaje y resumen juntos. Permite alterar cada parte. */
function enviar(
  uid: string,
  { mensaje = {}, resumen = {}, id = ID }: { mensaje?: object; resumen?: object; id?: string } = {},
) {
  const db = como(uid);
  const lote = writeBatch(db);
  const datos = { ...mensajeDe(uid), ...mensaje };
  lote.set(doc(db, CHAT, 'messages', id), datos);
  lote.update(doc(db, CHAT), {
    ultimo: { id, autorId: uid, texto: datos.texto, conFoto: datos.foto !== null },
    ultimoEn: serverTimestamp(),
    [`noLeidos.${uid === 'ana' ? 'beto' : 'ana'}`]: increment(1),
    ...resumen,
  });
  return lote.commit();
}

describe('quién lee', () => {
  const misChats = (db: Db, uid: string) =>
    getDocs(
      query(
        collection(db, 'chats'),
        where('participantes', 'array-contains', uid),
        orderBy('ultimoEn', 'desc'),
        limit(50),
      ),
    );
  const mensajes = (db: Db) =>
    getDocs(query(collection(db, CHAT, 'messages'), orderBy('creadoEn', 'desc'), limit(30)));

  it.each(['ana', 'beto'])('%s, que participa, lee el chat y sus mensajes', async (uid) => {
    const db = como(uid);
    await assertSucceeds(getDoc(doc(db, CHAT)));
    expect((await assertSucceeds(misChats(db, uid))).size).toBe(1);
    expect((await assertSucceeds(mensajes(db))).size).toBe(1);
    await assertSucceeds(getDoc(doc(db, CHAT, 'messages', ANTERIOR)));
    await assertSucceeds(getDoc(doc(db, `jobs/${TRABAJO}/proposals/beto`)));
  });

  it.each(['una tercera persona', 'una visita'])('%s no lee nada', async (quien) => {
    const db = quien === 'una visita' ? visita() : como('carla');
    await assertFails(getDoc(doc(db, CHAT)));
    await assertFails(misChats(db, 'ana'));
    await assertFails(getDocs(collection(db, 'chats')));
    await assertFails(mensajes(db));
    await assertFails(getDoc(doc(db, CHAT, 'messages', ANTERIOR)));
    await assertFails(getDoc(doc(db, `jobs/${TRABAJO}/proposals/beto`)));
  });

  it('nadie descarga la colección completa', async () => {
    await preparar('chats/ajeno', chatCon({ clientId: 'carla', participantes: ['carla', 'beto'] }));
    await assertFails(getDocs(collection(como('ana'), 'chats')));
  });
});

describe('enviar mensajes', () => {
  it('ambos participantes envían texto, foto o las dos cosas', async () => {
    await assertSucceeds(enviar('ana'));
    await assertSucceeds(enviar('beto', { id: 'mensajeNuevo00000002', mensaje: { foto: FOTO } }));
    await assertSucceeds(
      enviar('ana', { id: 'mensajeNuevo00000003', mensaje: { texto: '', foto: FOTO } }),
    );
    const chat = (await getDoc(doc(como('ana'), CHAT))).data();
    expect(chat?.noLeidos).toEqual({ ana: 2, beto: 4 });
  });

  it('una tercera persona no envía', async () => {
    await assertFails(enviar('carla'));
    await assertFails(enviar('carla', { mensaje: { autorId: 'ana' } }));
  });

  it.each<[string, { mensaje?: object; resumen?: object; id?: string }]>([
    ['a nombre de la otra persona', { mensaje: { autorId: 'beto' } }],
    ['como aviso del servidor', { mensaje: { tipo: 'aviso' } }],
    ['vacío', { mensaje: { texto: '' } }],
    ['solo con espacios', { mensaje: { texto: '   ' } }],
    ['demasiado largo', { mensaje: { texto: 'a'.repeat(1001) } }],
    ['con una ruta como foto', { mensaje: { foto: '../perfiles/beto' } }],
    ['con fecha inventada', { mensaje: { creadoEn: Timestamp.fromMillis(0) } }],
    ['con un campo desconocido', { mensaje: { pagado: true } }],
    ['con un ID raro', { id: 'corto' }],
    ['repitiendo uno anterior', { id: ANTERIOR }],
    ['con otro texto en el resumen', { resumen: { 'ultimo.texto': 'Te pagué' } }],
    ['sumando dos no leídos', { resumen: { 'noLeidos.beto': increment(2) } }],
    ['cambiando los no leídos propios', { resumen: { 'noLeidos.ana': 0 } }],
    ['cambiando la oferta', { resumen: { oferta: { monto: 1, estado: 'ACCEPTED' } } }],
    ['cambiando el estado del trabajo', { resumen: { trabajoEstado: 'COMPLETED' } }],
    ['marcando el trabajo como realizado', { resumen: { realizadoPor: ['ana', 'beto'] } }],
    ['cambiando la postulación', { resumen: { postulacion: 'WITHDRAWN' } }],
    ['cambiando las partes', { resumen: { participantes: ['ana', 'beto', 'carla'] } }],
  ])('se rechaza %s', async (_caso, cambios) => {
    await assertFails(enviar('ana', cambios));
  });

  it('el mensaje y el resumen van juntos o no van', async () => {
    const db = como('ana');
    await assertFails(setDoc(doc(db, CHAT, 'messages', ID), mensajeDe('ana')));
    await assertFails(
      updateDoc(doc(db, CHAT), {
        ultimo: { id: ID, autorId: 'ana', texto: 'Fantasma', conFoto: false },
        ultimoEn: serverTimestamp(),
        'noLeidos.beto': increment(1),
      }),
    );
  });

  it.each([
    ['retirada la postulación', { postulacion: 'WITHDRAWN' }],
    ['elegida otra persona', { postulacion: 'NOT_SELECTED', trabajoEstado: 'IN_PROGRESS' }],
    ['cancelado el trabajo', { trabajoEstado: 'CANCELLED' }],
    ['dada de baja la publicación', { trabajoEstado: 'TAKEN_DOWN' }],
    ['cancelada la contratación', { postulacion: 'INVITED', trabajoEstado: 'CANCELLED' }],
  ])('%s, se lee pero no se escribe', async (_caso, cambio) => {
    await preparar(CHAT, chatCon(cambio));
    await assertFails(enviar('ana'));
    await assertFails(enviar('beto'));
    await assertSucceeds(getDoc(doc(como('beto'), CHAT)));
    await assertSucceeds(updateDoc(doc(como('beto'), CHAT), { 'noLeidos.beto': 0 }));
  });
});

describe('oferta y avance', () => {
  it.each([
    ['con la publicación en revisión', { trabajoEstado: 'PENDING_REVIEW' }],
    ['en una contratación directa', { postulacion: 'INVITED', trabajoEstado: 'DIRECT_OFFER' }],
    ['con el trabajo en curso', { postulacion: 'ACCEPTED', trabajoEstado: 'IN_PROGRESS' }],
    ['con el trabajo realizado', { postulacion: 'ACCEPTED', trabajoEstado: 'COMPLETED' }],
  ])('%s, ambos siguen chateando', async (_caso, cambio) => {
    await preparar(CHAT, chatCon(cambio));
    await assertSucceeds(enviar('ana'));
    await assertSucceeds(enviar('beto', { id: 'mensajeNuevo00000002' }));
  });

  it.each([
    ['oferta.estado', 'ACCEPTED'],
    ['oferta.monto', 5000],
    ['trabajoEstado', 'IN_PROGRESS'],
    ['postulacion', 'ACCEPTED'],
    ['realizadoPor', ['ana', 'beto']],
  ])('nadie cambia "%s" desde el navegador', async (campo, valor) => {
    await preparar(CHAT, chatCon({ oferta: { id: ID, monto: 30000, estado: 'SENT' } }));
    await assertFails(updateDoc(doc(como('ana'), CHAT), { [campo]: valor }));
    await assertFails(updateDoc(doc(como('beto'), CHAT), { [campo]: valor }));
  });
});

describe('lo demás', () => {
  it('cada persona marca como leído solo lo suyo', async () => {
    await assertSucceeds(updateDoc(doc(como('ana'), CHAT), { 'noLeidos.ana': 0 }));
    await assertFails(updateDoc(doc(como('ana'), CHAT), { 'noLeidos.beto': 0 }));
    await assertFails(updateDoc(doc(como('ana'), CHAT), { 'noLeidos.ana': 7 }));
    await assertFails(updateDoc(doc(como('carla'), CHAT), { 'noLeidos.ana': 0 }));
  });

  it('nadie edita ni borra mensajes o chats', async () => {
    const db = como('beto');
    await assertFails(updateDoc(doc(db, CHAT, 'messages', ANTERIOR), { texto: 'Otra cosa' }));
    await assertFails(deleteDoc(doc(db, CHAT, 'messages', ANTERIOR)));
    await assertFails(deleteDoc(doc(db, CHAT)));
  });

  it('chats y postulaciones los crea solo el servidor', async () => {
    const db = como('carla');
    const propio = chatCon({ workerId: 'carla', participantes: ['ana', 'carla'] });
    await assertFails(setDoc(doc(db, `chats/${TRABAJO}_carla`), propio));
    await assertFails(
      setDoc(doc(db, `jobs/${TRABAJO}/proposals/carla`), { clientId: 'ana', workerId: 'carla' }),
    );
    const ruta = `jobs/${TRABAJO}/proposals/beto`;
    await assertFails(updateDoc(doc(como('beto'), ruta), { status: 'ACCEPTED' }));
    await assertFails(deleteDoc(doc(como('ana'), ruta)));
  });
});
