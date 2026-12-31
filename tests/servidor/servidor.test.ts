import { randomUUID } from 'node:crypto';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  setPersistence,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { getMetadata, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const PROYECTO = 'demo-oficioya';
/** El depósito que usa la app en modo local (.env.development). */
const CARPETA_RAIZ = 'gs://demo-oficioya.appspot.com';
const FOTO = 'fotoFicticia00000001';
const OTRA_FOTO = 'fotoFicticia00000002';

let entorno: RulesTestEnvironment;
const apps: FirebaseApp[] = [];

beforeAll(async () => {
  entorno = await initializeTestEnvironment({ projectId: PROYECTO, firestore: {}, storage: {} });
});
afterAll(async () => {
  await Promise.all(apps.map(deleteApp));
  await entorno.cleanup();
});

/** Una persona con su propia conexión. Sin cuenta si se pide una visita. */
async function persona(conCuenta = true) {
  const app = initializeApp({ projectId: PROYECTO, apiKey: 'demo' }, randomUUID());
  apps.push(app);
  const functions = getFunctions(app, 'southamerica-west1');
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  let uid = '';
  if (conCuenta) {
    const auth = getAuth(app);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    await setPersistence(auth, inMemoryPersistence);
    const correo = `${randomUUID()}@example.com`;
    uid = (await createUserWithEmailAndPassword(auth, correo, 'clave-ficticia')).user.uid;
  }
  return {
    uid,
    cancelar: httpsCallable(functions, 'cancelarTrabajo'),
    postular: httpsCallable<unknown, { chatId: string }>(functions, 'postular'),
    retirar: httpsCallable(functions, 'retirarPostulacion'),
  };
}

const nuevoId = () => randomUUID().replaceAll('-', '').slice(0, 20);

/** Prepara o revisa datos sin pasar por las reglas, como lo haría el servidor. */
async function comoServidor<T>(
  accion: (contexto: ReturnType<RulesTestEnvironment['unauthenticatedContext']>) => Promise<T>,
): Promise<T> {
  let resultado: { valor: T } | undefined;
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    resultado = { valor: await accion(contexto) };
  });
  if (!resultado) throw new Error('No hubo resultado');
  return resultado.valor;
}

const escribir = (ruta: string, datos: object) =>
  comoServidor((c) => setDoc(doc(c.firestore(), ruta), datos));
const leer = (ruta: string) =>
  comoServidor(async (c) => (await getDoc(doc(c.firestore(), ruta))).data());
const cambiar = (ruta: string, datos: object) =>
  comoServidor((c) => updateDoc(doc(c.firestore(), ruta), datos));
const avisosDe = (chatId: string) =>
  comoServidor(async (c) => {
    const { docs } = await getDocs(collection(c.firestore(), `chats/${chatId}/messages`));
    return docs.map((d) => d.data()).filter(({ tipo }) => tipo === 'aviso');
  });
const subir = (ruta: string) =>
  comoServidor((c) =>
    uploadBytes(ref(c.storage(CARPETA_RAIZ), ruta), new Uint8Array([1]), { contentType: 'image/jpeg' }).then(),
  );
const existe = (ruta: string) =>
  comoServidor((c) =>
    getMetadata(ref(c.storage(CARPETA_RAIZ), ruta)).then(
      () => true,
      (error: { code: string }) => {
        if (error.code === 'storage/object-not-found') return false;
        throw error;
      },
    ),
  );
const espera = { timeout: 15_000, interval: 250 };

describe('cancelarTrabajo', () => {
  it('cancela el propio, y repetirlo no falla', async () => {
    const ana = await persona();
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'OPEN', monto: 30000 });
    await ana.cancelar({ trabajoId: id });
    const trabajo = await leer(`jobs/${id}`);
    expect(trabajo).toMatchObject({ status: 'CANCELLED', monto: 30000 });
    expect(trabajo?.canceladoEn).toBeTruthy();
    await ana.cancelar({ trabajoId: id });
  });

  it('nadie cancela un trabajo ajeno', async () => {
    const [ana, beto, visita] = await Promise.all([persona(), persona(), persona(false)]);
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'OPEN' });
    await expect(beto.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    await expect(visita.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/unauthenticated',
    });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });
  });

  it('no cancela un trabajo en curso ni acepta IDs raros', async () => {
    const ana = await persona();
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'IN_PROGRESS' });
    await expect(ana.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    for (const trabajoId of [undefined, 5, '../users/ana', `${id}/x`]) {
      await expect(ana.cancelar({ trabajoId })).rejects.toMatchObject({
        code: 'functions/invalid-argument',
      });
    }
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS' });
  });
});

describe('cambios de perfil', () => {
  it('copia nombre y foto en lo publicado, solo de esa persona, y borra la foto anterior', async () => {
    const [ana, trabajo, oficio, ajeno] = [nuevoId(), nuevoId(), nuevoId(), nuevoId()];
    await escribir(`users/${ana}`, { nombre: 'Ana', foto: FOTO });
    await escribir(`jobs/${trabajo}`, { clientId: ana, nombre: 'Ana', status: 'OPEN' });
    await escribir(`services/${oficio}`, { workerId: ana, nombre: 'Ana', foto: FOTO });
    await escribir(`services/${ajeno}`, { workerId: 'otra', nombre: 'Ana', foto: null });
    await subir(`perfiles/${ana}/${FOTO}`);

    await comoServidor((c) =>
      updateDoc(doc(c.firestore(), `users/${ana}`), { nombre: 'Ana Nueva', foto: OTRA_FOTO }),
    );
    await vi.waitFor(async () => {
      expect(await leer(`services/${oficio}`)).toMatchObject({ nombre: 'Ana Nueva', foto: OTRA_FOTO });
      expect(await leer(`jobs/${trabajo}`)).toEqual({
        clientId: ana,
        nombre: 'Ana Nueva',
        status: 'OPEN',
      });
      expect(await existe(`perfiles/${ana}/${FOTO}`)).toBe(false);
    }, espera);
    expect(await leer(`services/${ajeno}`)).toMatchObject({ nombre: 'Ana' });
  });
});

describe('fotos quitadas', () => {
  it.each([
    ['services', 'oficios', 'workerId'],
    ['jobs', 'trabajos', 'clientId'],
  ])('en %s se borra solo la que ya no se usa', async (coleccion, carpeta, campoDuenio) => {
    const [ana, id] = [nuevoId(), nuevoId()];
    await subir(`${carpeta}/${ana}/${id}/${FOTO}`);
    await subir(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`);
    await escribir(`${coleccion}/${id}`, { [campoDuenio]: ana, fotos: [FOTO, OTRA_FOTO] });
    await escribir(`${coleccion}/${id}`, { [campoDuenio]: ana, fotos: [OTRA_FOTO] });
    await vi.waitFor(
      async () => expect(await existe(`${carpeta}/${ana}/${id}/${FOTO}`)).toBe(false),
      espera,
    );
    expect(await existe(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`)).toBe(true);

    await comoServidor((c) => deleteDoc(doc(c.firestore(), `${coleccion}/${id}`)));
    await vi.waitFor(
      async () => expect(await existe(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`)).toBe(false),
      espera,
    );
  });
});

describe('postular y retirar', () => {
  /** Ana publica; Beto y Carla tienen perfil. */
  async function escenario(cambios: object = {}) {
    const [ana, beto, carla] = await Promise.all([persona(), persona(), persona()]);
    const id = nuevoId();
    await escribir(`users/${ana.uid}`, { nombre: 'Ana', foto: FOTO });
    await escribir(`users/${beto.uid}`, { nombre: 'Beto' });
    await escribir(`users/${carla.uid}`, { nombre: 'Carla' });
    await escribir(`jobs/${id}`, {
      clientId: ana.uid,
      nombre: 'Ana',
      titulo: 'Reparar enchufe',
      monto: 30000,
      fecha: null,
      status: 'OPEN',
      ...cambios,
    });
    return { ana, beto, carla, id, chatDeBeto: `${id}_${beto.uid}` };
  }

  it('crea la postulación y el chat; repetir devuelve el mismo sin duplicar', async () => {
    const { ana, beto, id, chatDeBeto } = await escenario();
    const intentos = await Promise.all([1, 2, 3].map(() => beto.postular({ trabajoId: id })));
    expect(intentos.map(({ data }) => data.chatId)).toEqual(Array(3).fill(chatDeBeto));
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      jobId: id,
      clientId: ana.uid,
      clientNombre: 'Ana',
      clientFoto: FOTO,
      workerId: beto.uid,
      workerNombre: 'Beto',
      workerFoto: null,
      participantes: [ana.uid, beto.uid],
      postulacion: 'APPLIED',
      noLeidos: { [ana.uid]: 1, [beto.uid]: 0 },
    });
    expect(await leer(`jobs/${id}/proposals/${beto.uid}`)).toMatchObject({
      status: 'APPLIED',
      workerId: beto.uid,
      monto: 30000,
    });
    expect(await avisosDe(chatDeBeto)).toMatchObject([
      { autorId: beto.uid, texto: 'Postulación a "Reparar enchufe" por $30.000.' },
    ]);
  });

  it('nadie postula a su propio trabajo, sin sesión ni sin perfil', async () => {
    const { ana, id } = await escenario();
    const [visita, sinPerfil] = await Promise.all([persona(false), persona()]);
    await expect(ana.postular({ trabajoId: id })).rejects.toThrow(
      'No puedes postular a tu propio trabajo.',
    );
    await expect(visita.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/unauthenticated',
    });
    await expect(sinPerfil.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    await expect(ana.postular({ trabajoId: nuevoId() })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    expect(await leer(`chats/${id}_${ana.uid}`)).toBeUndefined();
  });

  it.each([
    ['cancelado', { status: 'CANCELLED' }],
    ['en curso', { status: 'IN_PROGRESS' }],
    ['con la fecha pasada', { fecha: Timestamp.fromMillis(Date.now() - 60_000) }],
  ])('no se postula a un trabajo %s', async (_caso, cambio) => {
    const { beto, id, chatDeBeto } = await escenario(cambio);
    await expect(beto.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    expect(await leer(`chats/${chatDeBeto}`)).toBeUndefined();
  });

  it('retirar deja un aviso y no toca a los demás; luego se puede volver', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await escenario();
    await Promise.all([beto.postular({ trabajoId: id }), carla.postular({ trabajoId: id })]);
    await beto.retirar({ trabajoId: id });
    await beto.retirar({ trabajoId: id });

    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      postulacion: 'WITHDRAWN',
      ultimo: { texto: 'Postulación retirada.', autorId: beto.uid },
      noLeidos: { [ana.uid]: 2, [beto.uid]: 0 },
    });
    expect(await leer(`jobs/${id}/proposals/${beto.uid}`)).toMatchObject({ status: 'WITHDRAWN' });
    expect(await leer(`chats/${id}_${carla.uid}`)).toMatchObject({ postulacion: 'APPLIED' });
    expect(await leer(`jobs/${id}/proposals/${carla.uid}`)).toMatchObject({ status: 'APPLIED' });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });

    await beto.postular({ trabajoId: id });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ postulacion: 'APPLIED' });
    expect(await avisosDe(chatDeBeto)).toHaveLength(3);
  });

  it('no se retira lo que no existe ni con el trabajo en curso', async () => {
    const { beto, carla, id } = await escenario();
    await beto.postular({ trabajoId: id });
    await expect(carla.retirar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    await cambiar(`jobs/${id}`, { status: 'IN_PROGRESS' });
    await expect(beto.retirar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
  });

  it('el chat sigue los cambios de título, nombre y cancelación', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await escenario();
    await Promise.all([beto.postular({ trabajoId: id }), carla.postular({ trabajoId: id })]);
    await carla.retirar({ trabajoId: id });
    await cambiar(`jobs/${id}`, { titulo: 'Reparar dos enchufes' });
    await cambiar(`users/${beto.uid}`, { nombre: 'Beto Nuevo' });
    await cambiar(`users/${ana.uid}`, { foto: OTRA_FOTO });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        titulo: 'Reparar dos enchufes',
        workerNombre: 'Beto Nuevo',
        clientNombre: 'Ana',
        clientFoto: OTRA_FOTO,
      });
    }, espera);

    await ana.cancelar({ trabajoId: id });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        trabajoEstado: 'CANCELLED',
        ultimo: { texto: 'Trabajo cancelado.', autorId: ana.uid },
        noLeidos: { [beto.uid]: 1 },
      });
      // Quien ya se había retirado no recibe otro aviso.
      expect(await leer(`chats/${id}_${carla.uid}`)).toMatchObject({
        trabajoEstado: 'CANCELLED',
        ultimo: { texto: 'Postulación retirada.' },
      });
    }, espera);
  });
});
