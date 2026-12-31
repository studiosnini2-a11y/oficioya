import { assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const COLECCIONES = [
  'users',
  'private',
  'services',
  'jobs',
  'jobs/trabajo1/proposals',
  'chats',
  'chats/chat1/messages',
  'payments',
  'reviews',
  'disputes',
  'identity',
  'coleccion-desconocida',
];

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await crearEntorno('firestore');
  // Los documentos existen de verdad: así se prueba el permiso y no la ausencia.
  await entorno.withSecurityRulesDisabled(async (admin) => {
    for (const ruta of COLECCIONES) {
      await setDoc(doc(admin.firestore(), ruta, 'ana'), { dato: 'ficticio' });
      expect((await getDoc(doc(admin.firestore(), ruta, 'ana'))).exists()).toBe(true);
    }
  });
});

afterAll(() => entorno.cleanup());

describe.each(['visita sin sesión', 'usuaria con sesión'])('Firestore cerrado: %s', (quien) => {
  it.each(COLECCIONES)('no lee ni escribe en %s', async (ruta) => {
    const contexto =
      quien === 'visita sin sesión'
        ? entorno.unauthenticatedContext()
        : entorno.authenticatedContext('ana');
    const db = contexto.firestore();

    await assertFails(getDoc(doc(db, ruta, 'ana')));
    await assertFails(getDocs(collection(db, ruta)));
    await assertFails(setDoc(doc(db, ruta, 'nuevo'), { dato: 'x' }));
    await assertFails(updateDoc(doc(db, ruta, 'ana'), { dato: 'x' }));
    await assertFails(deleteDoc(doc(db, ruta, 'ana')));
  });
});
