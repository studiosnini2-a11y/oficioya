import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';

/** Un proyecto ficticio por archivo, para que las pruebas no se mezclen. */
export function crearEntorno(nombre: string, projectId = `demo-reglas-${nombre}`) {
  return initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
}
