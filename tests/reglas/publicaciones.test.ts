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
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const ABIERTO = 'trabajoAbierto000001';
const EN_CURSO = 'trabajoEnCurso000001';
const CANCELADO = 'trabajoCancelado0001';
const DIRECTO = 'trabajoDirecto000001';
const OFICIO = 'oficioDeBeto00000001';
const NUEVO = 'publicacionNueva0001';
const FOTO = 'fotoFicticia00000001';

const futuro = () => Timestamp.fromMillis(Date.now() + 86_400_000);

const comunes = {
  titulo: 'Reparar enchufe',
  descripcion: 'El enchufe de la cocina no funciona.',
  categoria: 'Electricidad',
  comuna: 'Ñuñoa',
  monto: 30000,
  fotos: [FOTO],
};

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  entorno = await crearEntorno('publicaciones');
});
afterAll(() => entorno.cleanup());

beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (admin) => {
    const db = admin.firestore();
    const fechas = { creadoEn: Timestamp.now(), actualizadoEn: Timestamp.now() };
    await setDoc(doc(db, 'users/ana'), { nombre: 'Ana', comuna: 'Macul', ...fechas });
    await setDoc(doc(db, 'users/beto'), { nombre: 'Beto', comuna: 'Macul', foto: FOTO, ...fechas });
    const trabajo = { ...comunes, ...fechas, clientId: 'ana', nombre: 'Ana', fecha: null };
    await setDoc(doc(db, 'jobs', ABIERTO), { ...trabajo, status: 'OPEN' });
    await setDoc(doc(db, 'jobs', EN_CURSO), { ...trabajo, status: 'IN_PROGRESS', workerId: 'beto' });
    await setDoc(doc(db, 'jobs', CANCELADO), { ...trabajo, status: 'CANCELLED' });
    await setDoc(doc(db, 'jobs', DIRECTO), { ...trabajo, status: 'DIRECT_OFFER', workerId: 'beto' });
    await setDoc(doc(db, 'services', OFICIO), {
      ...comunes,
      ...fechas,
      workerId: 'beto',
      nombre: 'Beto',
      foto: FOTO,
    });
  });
});

const como = (uid: string) => entorno.authenticatedContext(uid).firestore();
const visita = () => entorno.unauthenticatedContext().firestore();

const trabajoNuevo = () => ({
  ...comunes,
  clientId: 'ana',
  nombre: 'Ana',
  fecha: futuro(),
  status: 'OPEN',
  creadoEn: serverTimestamp(),
  actualizadoEn: serverTimestamp(),
});

const oficioNuevo = () => ({
  ...comunes,
  workerId: 'beto',
  nombre: 'Beto',
  foto: FOTO,
  creadoEn: serverTimestamp(),
  actualizadoEn: serverTimestamp(),
});

const DATOS_INVALIDOS: [string, Record<string, unknown>][] = [
  ['título corto', { titulo: 'Hola' }],
  ['título en blanco', { titulo: '        ' }],
  ['descripción muy larga', { descripcion: 'a'.repeat(1001) }],
  ['categoría desconocida', { categoria: 'Astrología' }],
  ['comuna desconocida', { comuna: 'Atlantis' }],
  ['monto negativo', { monto: -5000 }],
  ['monto bajo el mínimo', { monto: 4999 }],
  ['monto con decimales', { monto: 5000.5 }],
  ['monto como texto', { monto: '30000' }],
  ['sin monto', { monto: null }],
  ['foto con una ruta ajena', { fotos: ['../../perfiles/beto'] }],
  ['foto que no es texto', { fotos: [123] }],
  ['campo desconocido', { verificado: true }],
  ['fecha de cambio inventada', { actualizadoEn: Timestamp.fromMillis(0) }],
];

describe('jobs: lectura', () => {
  const lista = (db: ReturnType<typeof visita>, campo: string, valor: string, tope = 20) =>
    getDocs(
      query(collection(db, 'jobs'), where(campo, '==', valor), orderBy('creadoEn', 'desc'), limit(tope)),
    );

  it('cualquiera ve los abiertos, también sin sesión', async () => {
    await assertSucceeds(getDoc(doc(visita(), 'jobs', ABIERTO)));
    const { docs } = await assertSucceeds(lista(visita(), 'status', 'OPEN'));
    expect(docs.map((d) => d.id)).toEqual([ABIERTO]);
  });

  it('los demás solo los ven sus partes', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'jobs', EN_CURSO)));
    await assertSucceeds(getDoc(doc(como('beto'), 'jobs', EN_CURSO)));
    await assertFails(getDoc(doc(como('carla'), 'jobs', EN_CURSO)));
    await assertFails(getDoc(doc(visita(), 'jobs', EN_CURSO)));
    await assertFails(getDoc(doc(como('beto'), 'jobs', CANCELADO)));
  });

  it('una contratación directa la ven solo sus dos partes', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'jobs', DIRECTO)));
    await assertSucceeds(getDoc(doc(como('beto'), 'jobs', DIRECTO)));
    await assertFails(getDoc(doc(como('carla'), 'jobs', DIRECTO)));
    await assertFails(getDoc(doc(visita(), 'jobs', DIRECTO)));
    await assertFails(lista(como('carla'), 'status', 'DIRECT_OFFER'));
    await assertFails(lista(como('carla'), 'workerId', 'beto'));
  });

  it('cada persona lista solo los suyos', async () => {
    const { size } = await assertSucceeds(lista(como('ana'), 'clientId', 'ana'));
    expect(size).toBe(4);
    await assertFails(lista(como('beto'), 'clientId', 'ana'));
    await assertFails(lista(como('beto'), 'status', 'CANCELLED'));
  });

  it('no se puede descargar la colección completa', async () => {
    await assertFails(getDocs(collection(como('ana'), 'jobs')));
    await assertFails(lista(visita(), 'status', 'OPEN', 51));
  });
});

describe('jobs: publicar', () => {
  it('se publica con sesión, a nombre propio y abierto', async () => {
    await assertSucceeds(setDoc(doc(como('ana'), 'jobs', NUEVO), trabajoNuevo()));
  });

  it('la fecha y las fotos son opcionales', async () => {
    await assertSucceeds(
      setDoc(doc(como('ana'), 'jobs', NUEVO), { ...trabajoNuevo(), fecha: null, fotos: [] }),
    );
  });

  it('no se publica sin sesión, por otra persona ni sin perfil', async () => {
    await assertFails(setDoc(doc(visita(), 'jobs', NUEVO), trabajoNuevo()));
    await assertFails(setDoc(doc(como('beto'), 'jobs', NUEVO), trabajoNuevo()));
    await assertFails(
      setDoc(doc(como('carla'), 'jobs', NUEVO), { ...trabajoNuevo(), clientId: 'carla' }),
    );
  });

  it.each([
    ...DATOS_INVALIDOS,
    ['nombre de otra persona', { nombre: 'Beto' }],
    ['otro estado', { status: 'COMPLETED' }],
    ['trabajador asignado', { workerId: 'beto' }],
    ['una contratación directa', { status: 'DIRECT_OFFER', workerId: 'beto' }],
    ['fecha pasada', { fecha: Timestamp.fromMillis(Date.now() - 60_000) }],
    ['fecha como texto', { fecha: 'mañana' }],
    ['cuatro fotos', { fotos: [FOTO, FOTO, FOTO, FOTO] }],
    ['fecha de creación inventada', { creadoEn: Timestamp.fromMillis(0) }],
  ])('se rechaza con %s', async (_caso, cambio) => {
    await assertFails(setDoc(doc(como('ana'), 'jobs', NUEVO), { ...trabajoNuevo(), ...cambio }));
  });

  it('se rechaza un ID con otro formato', async () => {
    await assertFails(setDoc(doc(como('ana'), 'jobs/corto'), trabajoNuevo()));
  });
});

describe('jobs: editar', () => {
  const editar = (uid: string, id: string, cambio: Record<string, unknown>) =>
    updateDoc(doc(como(uid), 'jobs', id), { actualizadoEn: serverTimestamp(), ...cambio });

  it('su dueña cambia los datos mientras está abierto', async () => {
    await assertSucceeds(editar('ana', ABIERTO, { monto: 45000, fotos: [], fecha: futuro() }));
    await assertFails(editar('beto', ABIERTO, { monto: 45000 }));
    await assertFails(editar('ana', EN_CURSO, { monto: 45000 }));
    await assertFails(editar('ana', CANCELADO, { monto: 45000 }));
    await assertFails(editar('ana', DIRECTO, { monto: 45000 }));
  });

  it.each([
    ...DATOS_INVALIDOS,
    ['estado: eso lo cambia el servidor', { status: 'CANCELLED' }],
    ['trabajador asignado', { workerId: 'beto' }],
    ['un acuerdo que nadie aceptó', { acuerdo: { monto: 5000 } }],
    ['otra dueña', { clientId: 'beto' }],
    ['otro nombre', { nombre: 'Otra' }],
  ])('se rechaza con %s', async (_caso, cambio) => {
    await assertFails(editar('ana', ABIERTO, cambio));
  });

  it('nadie los borra', async () => {
    await assertFails(deleteDoc(doc(como('ana'), 'jobs', ABIERTO)));
  });
});

describe('services', () => {
  it('cualquiera los ve, de a páginas', async () => {
    await assertSucceeds(getDoc(doc(visita(), 'services', OFICIO)));
    await assertSucceeds(getDocs(query(collection(visita(), 'services'), limit(20))));
    await assertFails(getDocs(collection(visita(), 'services')));
  });

  it('se publica con sesión y a nombre propio', async () => {
    await assertSucceeds(setDoc(doc(como('beto'), 'services', NUEVO), oficioNuevo()));
    await assertFails(setDoc(doc(como('ana'), 'services', NUEVO), oficioNuevo()));
    await assertFails(setDoc(doc(visita(), 'services', NUEVO), oficioNuevo()));
  });

  it('acepta seis fotos y no siete', async () => {
    const con = (cantidad: number) => ({ ...oficioNuevo(), fotos: Array(cantidad).fill(FOTO) });
    await assertSucceeds(setDoc(doc(como('beto'), 'services', NUEVO), con(6)));
    await assertFails(setDoc(doc(como('beto'), 'services', 'publicacionNueva0002'), con(7)));
  });

  it.each([
    ...DATOS_INVALIDOS,
    ['nombre de otra persona', { nombre: 'Ana' }],
    ['foto de perfil distinta', { foto: 'otraFoto000000000001' }],
    ['promedio inventado', { promedio: 5 }],
  ])('se rechaza con %s', async (_caso, cambio) => {
    await assertFails(setDoc(doc(como('beto'), 'services', NUEVO), { ...oficioNuevo(), ...cambio }));
  });

  it('solo su dueño lo edita y lo borra', async () => {
    const cambio = { monto: 50000, actualizadoEn: serverTimestamp() };
    await assertFails(updateDoc(doc(como('ana'), 'services', OFICIO), cambio));
    await assertFails(deleteDoc(doc(como('ana'), 'services', OFICIO)));
    await assertSucceeds(updateDoc(doc(como('beto'), 'services', OFICIO), cambio));
    await assertFails(updateDoc(doc(como('beto'), 'services', OFICIO), { ...cambio, workerId: 'ana' }));
    await assertFails(updateDoc(doc(como('beto'), 'services', OFICIO), { ...cambio, promedio: 5 }));
    await assertSucceeds(deleteDoc(doc(como('beto'), 'services', OFICIO)));
  });
});
