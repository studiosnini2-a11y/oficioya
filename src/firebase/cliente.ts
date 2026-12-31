import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import type { Entorno } from '../config/entorno.ts';

export interface ServiciosFirebase {
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
}

/** Los puertos deben coincidir con los de firebase.json. */
const EMULADOR = { host: '127.0.0.1', auth: 9099, firestore: 8080, storage: 9199 };

/** Conecta Firebase. En el entorno local usa siempre los emuladores. */
export function conectarFirebase(entorno: Entorno): ServiciosFirebase {
  const app = initializeApp(entorno.firebase);
  const servicios = { auth: getAuth(app), db: getFirestore(app), storage: getStorage(app) };
  // Idioma de los correos y ventanas que envía Firebase.
  servicios.auth.languageCode = 'es';

  if (entorno.nombre === 'local') {
    connectAuthEmulator(servicios.auth, `http://${EMULADOR.host}:${EMULADOR.auth}`, {
      disableWarnings: true,
    });
    connectFirestoreEmulator(servicios.db, EMULADOR.host, EMULADOR.firestore);
    connectStorageEmulator(servicios.storage, EMULADOR.host, EMULADOR.storage);
  }

  return servicios;
}
