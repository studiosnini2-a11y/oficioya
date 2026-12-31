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
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const TRABAJO = 'trabajoDeAna00000001';
const CHAT = `chats/${TRABAJO}_beto`;
/** Carla también postuló, pero no la eligieron. */
const CHAT_DE_CARLA = `chats/${TRABAJO}_carla`;
const NOTA = `reviews/${TRABAJO}_ana`;

let entorno: RulesTestEnvironment;
beforeAll(async () => {
  entorno = await crearEntorno('reclamos');
});
afterAll(() => entorno.cleanup());

const preparar = (ruta: string, datos: object) =>
  entorno.withSecurityRulesDisabled((admin) => setDoc(doc(admin.firestore(), ruta), datos));
const como = (uid: string) => entorno.authenticatedContext(uid).firestore();
const visita = () => entorno.unauthenticatedContext().firestore();

async function dejarTrabajoEn(estado: string) {
  await preparar(`jobs/${TRABAJO}`, { clientId: 'ana', workerId: 'beto', status: estado });
  for (const [ruta, workerId, postulacion] of [
    [CHAT, 'beto', 'ACCEPTED'],
    [CHAT_DE_CARLA, 'carla', 'NOT_SELECTED'],
  ] as const) {
    await preparar(ruta, {
      jobId: TRABAJO,
      clientId: 'ana',
      workerId,
      participantes: ['ana', workerId],
      trabajoEstado: estado,
      postulacion,
      ultimo: { id: 'x', autorId: 'ana', texto: 'Hola', conFoto: false },
      noLeidos: { ana: 0, [workerId]: 0 },
    });
    await preparar(`${ruta}/messages/m1`, { autorId: 'ana', texto: 'Hola' });
  }
}

beforeEach(async () => {
  await entorno.clearFirestore();
  await dejarTrabajoEn('DISPUTED');
  await preparar('admins/dani', {});
  await preparar('users/beto', {
    nombre: 'Beto',
    comuna: 'Macul',
    calificaciones: { trabajador: { suma: 3, cantidad: 1, promedio: 3 } },
  });
  await preparar(NOTA, { autorId: 'ana', paraId: 'beto', nota: 3, creadoEn: Timestamp.now() });
  await preparar(`disputes/${TRABAJO}`, {
    participantes: ['ana', 'beto'],
    estado: 'OPEN',
    creadoEn: Timestamp.now(),
  });
});

describe('permiso de administración', () => {
  it('nadie se lo da, ni siquiera quien ya administra', async () => {
    for (const uid of ['ana', 'dani']) {
      await assertFails(setDoc(doc(como(uid), 'admins/ana'), {}));
      await assertFails(getDocs(query(collection(como(uid), 'admins'), limit(10))));
    }
    await assertFails(deleteDoc(doc(como('dani'), 'admins/dani')));
    await assertSucceeds(getDoc(doc(como('ana'), 'admins/ana')));
    await assertFails(getDoc(doc(como('ana'), 'admins/dani')));
  });
});

describe('calificaciones', () => {
  it('las ve cualquiera, de a una página', async () => {
    await assertSucceeds(getDoc(doc(visita(), NOTA)));
    const deBeto = query(
      collection(visita(), 'reviews'),
      where('paraId', '==', 'beto'),
      orderBy('creadoEn', 'desc'),
    );
    await assertSucceeds(getDocs(query(deBeto, limit(20))));
    await assertFails(getDocs(deBeto));
  });

  it('nadie las escribe ni cambia su promedio desde el navegador', async () => {
    await assertFails(setDoc(doc(como('ana'), `reviews/${TRABAJO}_nueva`), { nota: 5 }));
    await assertFails(updateDoc(doc(como('ana'), NOTA), { nota: 1 }));
    await assertFails(deleteDoc(doc(como('beto'), NOTA)));
    await assertFails(
      updateDoc(doc(como('beto'), 'users/beto'), {
        'calificaciones.trabajador.promedio': 5,
        actualizadoEn: serverTimestamp(),
      }),
    );
    // Lo suyo sí lo puede cambiar, y conserva el promedio.
    await assertSucceeds(
      updateDoc(doc(como('beto'), 'users/beto'), {
        nombre: 'Beto Nuevo',
        actualizadoEn: serverTimestamp(),
      }),
    );
  });
});

describe('reclamos', () => {
  const lista = (uid: string) =>
    query(
      collection(como(uid), 'disputes'),
      where('estado', '==', 'OPEN'),
      orderBy('creadoEn', 'desc'),
      limit(20),
    );

  it('los leen las partes y la administración, que además los lista', async () => {
    for (const uid of ['ana', 'beto', 'dani']) {
      await assertSucceeds(getDoc(doc(como(uid), `disputes/${TRABAJO}`)));
    }
    await assertFails(getDoc(doc(como('carla'), `disputes/${TRABAJO}`)));
    await assertFails(getDoc(doc(visita(), `disputes/${TRABAJO}`)));
    await assertSucceeds(getDocs(lista('dani')));
    await assertFails(getDocs(lista('ana')));
  });

  it('nadie los escribe desde el navegador', async () => {
    for (const uid of ['ana', 'dani']) {
      await assertFails(updateDoc(doc(como(uid), `disputes/${TRABAJO}`), { estado: 'RESOLVED' }));
      await assertFails(setDoc(doc(como(uid), 'disputes/otro'), { participantes: [uid] }));
      await assertFails(updateDoc(doc(como(uid), `jobs/${TRABAJO}`), { status: 'COMPLETED' }));
    }
  });
});

describe('lo que ve la administración', () => {
  const mensajes = (uid: string, chat: string) =>
    query(collection(como(uid), `${chat}/messages`), limit(30));

  it('con el reclamo abierto, el trabajo y el chat de las dos partes', async () => {
    await assertSucceeds(getDoc(doc(como('dani'), `jobs/${TRABAJO}`)));
    await assertSucceeds(getDoc(doc(como('dani'), CHAT)));
    await assertSucceeds(getDocs(mensajes('dani', CHAT)));
    // El de otra postulante no tiene que ver con el reclamo.
    await assertFails(getDoc(doc(como('dani'), CHAT_DE_CARLA)));
    await assertFails(getDocs(mensajes('dani', CHAT_DE_CARLA)));
    // Una persona cualquiera, nada.
    await assertFails(getDoc(doc(como('carla'), `jobs/${TRABAJO}`)));
    await assertFails(getDocs(mensajes('carla', CHAT)));
  });

  it.each(['IN_PROGRESS', 'COMPLETED', 'CANCELLED'])('con el trabajo en %s, nada', async (estado) => {
    await dejarTrabajoEn(estado);
    await assertFails(getDoc(doc(como('dani'), `jobs/${TRABAJO}`)));
    await assertFails(getDoc(doc(como('dani'), CHAT)));
    await assertFails(getDocs(mensajes('dani', CHAT)));
  });

  it('no escribe en el chat; las partes siguen conversando', async () => {
    const escribir = (uid: string, para: string) => {
      const db = como(uid);
      const id = 'mensajeNuevo00000001';
      return writeBatch(db)
        .set(doc(db, `${CHAT}/messages/${id}`), {
          autorId: uid,
          tipo: 'mensaje',
          texto: 'Tengo fotos',
          foto: null,
          creadoEn: serverTimestamp(),
        })
        .update(doc(db, CHAT), {
          ultimo: { id, autorId: uid, texto: 'Tengo fotos', conFoto: false },
          ultimoEn: serverTimestamp(),
          [`noLeidos.${para}`]: increment(1),
        })
        .commit();
    };
    await assertFails(escribir('dani', 'beto'));
    await assertFails(updateDoc(doc(como('dani'), CHAT), { 'noLeidos.ana': 0 }));
    await assertSucceeds(escribir('ana', 'beto'));
  });
});
