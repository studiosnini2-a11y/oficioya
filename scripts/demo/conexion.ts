import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import emuladores from '../../firebase.json' with { type: 'json' };
import { crearServicioCalificaciones } from '../../src/calificaciones/servicioFirebase.ts';
import { crearServicioChats } from '../../src/chats/servicioFirebase.ts';
import type { Chat } from '../../src/chats/tipos.ts';
import { leerEntorno, type Entorno } from '../../src/config/entorno.ts';
import { codigoDeError } from '../../src/cuentas/errores.ts';
import { crearServicioCuentas } from '../../src/cuentas/servicioFirebase.ts';
import { crearAlmacenFotos } from '../../src/fotos/servicioFotos.ts';
import { crearServicioIdentidad } from '../../src/identidad/servicioFirebase.ts';
import { crearServicioOfertas } from '../../src/ofertas/servicioFirebase.ts';
import { crearServicioPublicaciones } from '../../src/publicaciones/servicioFirebase.ts';
import { crearServicioReclamos } from '../../src/reclamos/servicioFirebase.ts';
import { correoDe, PERSONAS, type Clave } from './datos.ts';

const ARCHIVO_CLAVE = '.env.demo';
const REGION = 'southamerica-west1';
const LOCAL = '127.0.0.1';

/** Sin argumento, los emuladores. Nunca un proyecto de personas reales. */
export function elegirEntorno(destino: string | undefined): Entorno {
  if (destino !== undefined && destino !== 'internet') {
    throw new Error('Usa "npm.cmd run demo" o "npm.cmd run demo internet".');
  }
  const archivo = destino === 'internet' ? '.env.demostracion' : '.env.development';
  if (!existsSync(archivo)) throw new Error(`Falta el archivo ${archivo} en la carpeta del proyecto.`);
  loadEnvFile(archivo);
  const entorno = leerEntorno(process.env);
  const esperado = destino === 'internet' ? 'demostracion' : 'local';
  if (entorno.nombre !== esperado) throw new Error(`${archivo} debe tener VITE_ENTORNO=${esperado}.`);
  return entorno;
}

/**
 * La contraseña de las cuentas de la demo. Se inventa una vez y queda en este
 * computador: el archivo no se sube a GitHub.
 */
export function leerClave(): string {
  if (!existsSync(ARCHIVO_CLAVE)) {
    writeFileSync(ARCHIVO_CLAVE, `CLAVE_DEMO=${randomBytes(9).toString('base64url')}\n`);
  }
  loadEnvFile(ARCHIVO_CLAVE);
  const clave = process.env.CLAVE_DEMO;
  if (!clave) throw new Error(`Falta CLAVE_DEMO en ${ARCHIVO_CLAVE}. Borra ese archivo y repite.`);
  return clave;
}

const apps: FirebaseApp[] = [];
export const desconectar = () => Promise.all(apps.map(deleteApp));

function conectar({ nombre, firebase }: Entorno, clave: Clave) {
  const app = initializeApp(firebase, clave);
  apps.push(app);
  const servicios = {
    auth: getAuth(app),
    db: getFirestore(app),
    storage: getStorage(app),
    functions: getFunctions(app, REGION),
  };
  if (nombre === 'local') {
    const { auth, firestore, storage, functions } = emuladores.emulators;
    connectAuthEmulator(servicios.auth, `http://${LOCAL}:${auth.port}`, { disableWarnings: true });
    connectFirestoreEmulator(servicios.db, LOCAL, firestore.port);
    connectStorageEmulator(servicios.storage, LOCAL, storage.port);
    connectFunctionsEmulator(servicios.functions, LOCAL, functions.port);
  }
  return servicios;
}

/**
 * Entra con la cuenta de esa persona, o la crea, y devuelve los mismos servicios
 * que usa la app: todo pasa por las reglas y el servidor, sin permisos especiales.
 */
export async function entrar(entorno: Entorno, quien: Clave, clave: string) {
  const firebase = conectar(entorno, quien);
  const { auth, functions } = firebase;
  await setPersistence(auth, inMemoryPersistence);
  const correo = correoDe(quien);
  const { user } = await createUserWithEmailAndPassword(auth, correo, clave).catch(
    (error: unknown) => {
      if (codigoDeError(error) !== 'auth/email-already-in-use') throw error;
      return signInWithEmailAndPassword(auth, correo, clave);
    },
  );
  const fotos = crearAlmacenFotos(firebase.storage, firebase.db);
  const cuentas = crearServicioCuentas(firebase, fotos);
  const chats = crearServicioChats(firebase, fotos);
  const { nombre, comuna } = PERSONAS[quien];
  if (!(await cuentas.leerPerfil(user.uid))) {
    await cuentas.guardarPerfil(user.uid, { nombre, comuna, telefono: null });
  }
  return {
    uid: user.uid,
    cuentas,
    chats,
    publicaciones: crearServicioPublicaciones(firebase, fotos),
    ofertas: crearServicioOfertas(firebase),
    calificaciones: crearServicioCalificaciones(firebase),
    reclamos: crearServicioReclamos(firebase),
    identidad: crearServicioIdentidad(firebase),
    /** La app lee las fotos con funciones del navegador; aquí se envían directo. */
    enviarIdentidad: httpsCallable(functions, 'enviarIdentidad', { timeout: 120_000 }),
    leerChat: (id: string) =>
      new Promise<Chat>((resolver, rechazar) => {
        const detener = chats.escucharChat(id, {
          alRecibir: (chat) => {
            resolver(chat);
            // El primer dato puede llegar antes de que exista "detener".
            queueMicrotask(() => detener());
          },
          alFallar: rechazar,
        });
      }),
  };
}

export type Sesion = Awaited<ReturnType<typeof entrar>>;
