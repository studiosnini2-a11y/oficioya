import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await crearEntorno('cuentas');
});
afterAll(() => entorno.cleanup());

beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (admin) => {
    const db = admin.firestore();
    const fecha = Timestamp.now();
    await setDoc(doc(db, 'users/ana'), {
      nombre: 'Ana',
      comuna: 'Macul',
      creadoEn: fecha,
      actualizadoEn: fecha,
      // Los escribe el servidor; Ana no debe poder tocarlos.
      promedio: 4,
      verificado: false,
    });
    await setDoc(doc(db, 'private/ana'), { telefono: '+56911111111', actualizadoEn: fecha });
  });
});

const como = (uid: string) => entorno.authenticatedContext(uid).firestore();
const visita = () => entorno.unauthenticatedContext().firestore();

const publicoNuevo = () => ({
  nombre: 'Beto',
  comuna: 'Ñuñoa',
  creadoEn: serverTimestamp(),
  actualizadoEn: serverTimestamp(),
});

describe('users', () => {
  it('lo lee cualquier persona con sesión, de a un perfil', async () => {
    await assertSucceeds(getDoc(doc(como('beto'), 'users/ana')));
    await assertFails(getDoc(doc(visita(), 'users/ana')));
    await assertFails(getDocs(collection(como('ana'), 'users')));
  });

  it('cada persona crea solo su propio perfil', async () => {
    await assertSucceeds(setDoc(doc(como('beto'), 'users/beto'), publicoNuevo()));
    await assertFails(setDoc(doc(como('beto'), 'users/carla'), publicoNuevo()));
    await assertFails(setDoc(doc(visita(), 'users/beto'), publicoNuevo()));
  });

  it.each([
    ['verificado', { verificado: true }],
    ['promedio', { promedio: 5 }],
    ['teléfono a la vista', { telefono: '+56911111111' }],
    ['nombre muy corto', { nombre: 'B' }],
    ['nombre muy largo', { nombre: 'B'.repeat(61) }],
    ['nombre en blanco', { nombre: '    ' }],
    ['nombre que no es texto', { nombre: 123 }],
    ['comuna vacía', { comuna: '' }],
    ['fecha de creación inventada', { creadoEn: Timestamp.fromMillis(0) }],
  ])('no se crea con %s', async (_caso, cambio) => {
    await assertFails(setDoc(doc(como('beto'), 'users/beto'), { ...publicoNuevo(), ...cambio }));
  });

  it('su dueña cambia nombre y comuna sin perder lo del servidor', async () => {
    const ref = doc(como('ana'), 'users/ana');
    await assertSucceeds(
      updateDoc(ref, { nombre: 'Ana P', comuna: 'La Reina', actualizadoEn: serverTimestamp() }),
    );
    expect((await getDoc(ref)).data()).toMatchObject({ nombre: 'Ana P', promedio: 4 });
  });

  it.each([
    ['se verifica sola', { verificado: true }],
    ['sube su promedio', { promedio: 5 }],
    ['borra su promedio', { promedio: deleteField() }],
    ['cambia su fecha de creación', { creadoEn: serverTimestamp() }],
    ['borra su nombre', { nombre: deleteField() }],
    ['usa como foto una ruta', { foto: 'perfiles/beto/x' }],
    ['usa como foto otra cosa', { foto: 5 }],
  ])('su dueña no %s', async (_caso, cambio) => {
    await assertFails(
      updateDoc(doc(como('ana'), 'users/ana'), { ...cambio, actualizadoEn: serverTimestamp() }),
    );
  });

  it('su dueña pone y quita su foto', async () => {
    const ref = doc(como('ana'), 'users/ana');
    const actualizadoEn = serverTimestamp();
    await assertSucceeds(updateDoc(ref, { foto: 'fotoFicticia00000001', actualizadoEn }));
    await assertSucceeds(updateDoc(ref, { foto: null, actualizadoEn }));
  });

  it('nadie más lo cambia y nadie lo borra', async () => {
    const cambio = { nombre: 'Otra', actualizadoEn: serverTimestamp() };
    await assertFails(updateDoc(doc(como('beto'), 'users/ana'), cambio));
    await assertFails(deleteDoc(doc(como('ana'), 'users/ana')));
  });
});

describe('private', () => {
  const datos = (telefono: unknown) => ({ telefono, actualizadoEn: serverTimestamp() });

  it('solo lo lee su dueña', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'private/ana')));
    await assertFails(getDoc(doc(como('beto'), 'private/ana')));
    await assertFails(getDoc(doc(visita(), 'private/ana')));
    await assertFails(getDocs(collection(como('ana'), 'private')));
  });

  it('solo lo escribe su dueña y nadie lo borra', async () => {
    await assertSucceeds(setDoc(doc(como('beto'), 'private/beto'), datos(null)));
    await assertSucceeds(setDoc(doc(como('ana'), 'private/ana'), datos('+56922222222')));
    await assertFails(setDoc(doc(como('beto'), 'private/ana'), datos('+56922222222')));
    await assertFails(deleteDoc(doc(como('ana'), 'private/ana')));
  });

  it.each(['911111111', '+5691111', '+56911111111\n', '', 56911111111])(
    'rechaza el teléfono %j',
    async (telefono) => {
      await assertFails(setDoc(doc(como('ana'), 'private/ana'), datos(telefono)));
    },
  );

  it('rechaza campos desconocidos', async () => {
    await assertFails(setDoc(doc(como('ana'), 'private/ana'), { ...datos(null), rut: 'x' }));
  });
});
