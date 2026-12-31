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
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { getMetadata, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll } from 'vitest';

const PROYECTO = 'demo-oficioya';
/** El depósito que usa la app en modo local (.env.development). */
const CARPETA_RAIZ = 'gs://demo-oficioya.appspot.com';
export const FOTO = 'fotoFicticia00000001';
export const OTRA_FOTO = 'fotoFicticia00000002';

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
export async function persona(conCuenta = true) {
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
    enviarOferta: httpsCallable(functions, 'enviarOferta'),
    responderOferta: httpsCallable(functions, 'responderOferta'),
    marcarRealizado: httpsCallable(functions, 'marcarRealizado'),
    calificar: httpsCallable(functions, 'calificar'),
    cancelarEnCurso: httpsCallable(functions, 'cancelarEnCurso'),
    abrirReclamo: httpsCallable(functions, 'abrirReclamo'),
    resolverReclamo: httpsCallable(functions, 'resolverReclamo'),
    revisar: httpsCallable(functions, 'revisarPublicacion'),
    enviarIdentidad: httpsCallable(functions, 'enviarIdentidad'),
    revisarIdentidad: httpsCallable(functions, 'revisarIdentidad'),
    contratarDirecto: httpsCallable<unknown, { chatId: string }>(functions, 'contratarDirecto'),
  };
}

export const nuevoId = () => randomUUID().replaceAll('-', '').slice(0, 20);

/** Prepara o revisa datos sin pasar por las reglas, como lo haría el servidor. */
export async function comoServidor<T>(
  accion: (contexto: ReturnType<RulesTestEnvironment['unauthenticatedContext']>) => Promise<T>,
): Promise<T> {
  let resultado: { valor: T } | undefined;
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    resultado = { valor: await accion(contexto) };
  });
  if (!resultado) throw new Error('No hubo resultado');
  return resultado.valor;
}

export const escribir = (ruta: string, datos: object) =>
  comoServidor((c) => setDoc(doc(c.firestore(), ruta), datos));
export const leer = (ruta: string) =>
  comoServidor(async (c) => (await getDoc(doc(c.firestore(), ruta))).data());
export const cambiar = (ruta: string, datos: object) =>
  comoServidor((c) => updateDoc(doc(c.firestore(), ruta), datos));
export const avisosDe = (chatId: string) =>
  comoServidor(async (c) => {
    const { docs } = await getDocs(collection(c.firestore(), `chats/${chatId}/messages`));
    return docs.map((d) => d.data()).filter(({ tipo }) => tipo === 'aviso');
  });
export const subir = (ruta: string) =>
  comoServidor((c) =>
    uploadBytes(ref(c.storage(CARPETA_RAIZ), ruta), new Uint8Array([1]), { contentType: 'image/jpeg' }).then(),
  );
export const existe = (ruta: string) =>
  comoServidor((c) =>
    getMetadata(ref(c.storage(CARPETA_RAIZ), ruta)).then(
      () => true,
      (error: { code: string }) => {
        if (error.code === 'storage/object-not-found') return false;
        throw error;
      },
    ),
  );
export const espera = { timeout: 15_000, interval: 250 };

/** Ana publica; Beto y Carla tienen perfil. */
export async function escenario(cambios: object = {}) {
  const [ana, beto, carla] = await Promise.all([persona(), persona(), persona()]);
  const id = nuevoId();
  await escribir(`users/${ana.uid}`, { nombre: 'Ana', foto: FOTO, verified: true });
  await escribir(`users/${beto.uid}`, { nombre: 'Beto', verified: true });
  await escribir(`users/${carla.uid}`, { nombre: 'Carla', verified: true });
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
