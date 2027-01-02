import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import type { Entorno } from '../config/entorno.ts';

export interface ServiciosFirebase {
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
}

/** Debe coincidir con functions/src/configuracion.ts. */
const REGION = 'southamerica-west1';

/** Conecta Firebase. En el entorno local usa siempre los emuladores. */
export function conectarFirebase(entorno: Entorno): ServiciosFirebase {
  const app = initializeApp(entorno.firebase);
  // Va antes que los demás servicios: así todas sus peticiones llevan la prueba.
  if (entorno.claveAppCheck) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(entorno.claveAppCheck),
      isTokenAutoRefreshEnabled: true,
    });
  }
  const servicios = {
    auth: getAuth(app),
    db: getFirestore(app),
    storage: getStorage(app),
    functions: getFunctions(app, REGION),
  };
  // Idioma de los correos y ventanas que envía Firebase.
  servicios.auth.languageCode = 'es';

  if (entorno.nombre === 'local') {
    // Los emuladores se alcanzan por la misma dirección de la app, y Vite les pasa
    // las peticiones (vite.config.ts). Así también funcionan desde el celular.
    const { hostname, host, port } = window.location;
    const puerto = Number(port);
    connectAuthEmulator(servicios.auth, `http://${host}`, { disableWarnings: true });
    connectFirestoreEmulator(servicios.db, hostname, puerto);
    connectStorageEmulator(servicios.storage, hostname, puerto);
    connectFunctionsEmulator(servicios.functions, hostname, puerto);
  }

  return servicios;
}
