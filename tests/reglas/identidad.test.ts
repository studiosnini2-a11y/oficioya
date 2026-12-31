import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const TRABAJO = 'trabajoDeAna00000001';
const OFICIO = 'oficioDeAna000000001';
const publicacion = {
  nombre: 'Ana',
  titulo: 'Reparar enchufe',
  descripcion: 'El enchufe de la cocina no funciona.',
  categoria: 'Electricidad',
  comuna: 'Ñuñoa',
  monto: 30000,
  fotos: [],
  status: 'PENDING_REVIEW',
};
const trabajo = { ...publicacion, clientId: 'ana', fecha: null };
const oficio = { ...publicacion, workerId: 'ana', foto: null };

let entorno: RulesTestEnvironment;
beforeAll(async () => {
  entorno = await crearEntorno('identidad');
});
afterAll(() => entorno.cleanup());

const preparar = (ruta: string, datos: object) =>
  entorno.withSecurityRulesDisabled((admin) => setDoc(doc(admin.firestore(), ruta), datos));
const como = (uid: string) => entorno.authenticatedContext(uid).firestore();
const visita = () => entorno.unauthenticatedContext().firestore();
const perfil = (verified?: boolean) =>
  preparar('users/ana', { nombre: 'Ana', comuna: 'Macul', ...(verified !== undefined && { verified }) });

beforeEach(async () => {
  await entorno.clearFirestore();
  await perfil();
  await preparar('admins/eva', {});
  await preparar('identity/ana', { rut: '45000001-9', status: 'PENDING', enviadoEn: Timestamp.now() });
});

describe('identity', () => {
  const pendientes = (db: ReturnType<typeof visita>, tope = 20) =>
    getDocs(
      query(
        collection(db, 'identity'),
        where('status', '==', 'PENDING'),
        orderBy('enviadoEn', 'desc'),
        limit(tope),
      ),
    );

  it('la leen solo su dueña y la administración, que además las lista', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'identity/ana')));
    await assertSucceeds(getDoc(doc(como('eva'), 'identity/ana')));
    await assertSucceeds(getDoc(doc(como('beto'), 'identity/beto')));
    await assertFails(getDoc(doc(como('beto'), 'identity/ana')));
    await assertFails(getDoc(doc(visita(), 'identity/ana')));
    await assertSucceeds(pendientes(como('eva')));
    await assertFails(pendientes(como('eva'), 51));
    await assertFails(pendientes(como('ana')));
  });

  it('nadie la escribe desde el navegador, ni la administración', async () => {
    for (const uid of ['ana', 'eva']) {
      await assertFails(updateDoc(doc(como(uid), 'identity/ana'), { status: 'APPROVED' }));
      await assertFails(setDoc(doc(como(uid), `identity/${uid}`), { status: 'APPROVED' }));
      await assertFails(deleteDoc(doc(como(uid), 'identity/ana')));
    }
  });
});

describe('verified', () => {
  const editar = (cambio: object) =>
    updateDoc(doc(como('ana'), 'users/ana'), { ...cambio, actualizadoEn: serverTimestamp() });

  it('nadie se verifica por su cuenta', async () => {
    await assertFails(editar({ verified: true }));
    await assertFails(updateDoc(doc(como('eva'), 'users/ana'), { verified: true }));
    await assertFails(
      setDoc(doc(como('carla'), 'users/carla'), {
        nombre: 'Carla',
        comuna: 'Macul',
        verified: true,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      }),
    );
  });

  it('con la identidad verificada el nombre no cambia; lo demás sí', async () => {
    await assertSucceeds(editar({ nombre: 'Ana Dos' }));
    await perfil(true);
    await assertFails(editar({ nombre: 'Otra Persona' }));
    await assertSucceeds(editar({ nombre: 'Ana', comuna: 'Ñuñoa' }));
    await assertFails(editar({ verified: false }));
  });
});

describe.each([
  ['jobs', TRABAJO, trabajo],
  ['services', OFICIO, oficio],
])('publicar en %s', (coleccion, id, datos) => {
  const fechas = () => ({ creadoEn: serverTimestamp(), actualizadoEn: serverTimestamp() });
  const publicar = () => setDoc(doc(como('ana'), coleccion, id), { ...datos, ...fechas() });
  const editar = () =>
    updateDoc(doc(como('ana'), coleccion, id), {
      monto: 45000,
      status: 'PENDING_REVIEW',
      actualizadoEn: serverTimestamp(),
    });

  it.each([undefined, false])('no se puede con verified en %s', async (verified) => {
    await perfil(verified);
    await assertFails(publicar());
    await preparar(`${coleccion}/${id}`, { ...datos, status: 'OPEN' });
    await assertFails(editar());
  });

  it('se puede con la identidad verificada', async () => {
    await perfil(true);
    await assertSucceeds(publicar());
    await assertSucceeds(editar());
  });
});
