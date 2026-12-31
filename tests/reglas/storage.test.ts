import { assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, listAll, ref, uploadString } from 'firebase/storage';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const RUTA = 'identity/ana/archivo.txt';
let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await crearEntorno('storage');
  await entorno.withSecurityRulesDisabled(async (admin) => {
    await uploadString(ref(admin.storage(), RUTA), 'contenido ficticio');
    await getBytes(ref(admin.storage(), RUTA));
  });
});

afterAll(() => entorno.cleanup());

describe('Storage cerrado', () => {
  it.each(['visita sin sesión', 'usuaria con sesión'])('%s no accede a archivos', async (quien) => {
    const contexto =
      quien === 'visita sin sesión'
        ? entorno.unauthenticatedContext()
        : entorno.authenticatedContext('ana');
    const storage = contexto.storage();

    await assertFails(getBytes(ref(storage, RUTA)));
    await assertFails(listAll(ref(storage, 'identity/ana')));
    await assertFails(uploadString(ref(storage, 'identity/ana/nuevo.txt'), 'x'));
    await assertFails(deleteObject(ref(storage, RUTA)));
  });
});
