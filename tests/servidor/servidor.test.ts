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
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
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
  return { uid, cancelar: httpsCallable(functions, 'cancelarTrabajo') };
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
