import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { crearEntorno } from './entorno.ts';

const FOTO = 'fotoPublicada0000001';
const SIN_PUBLICAR = 'fotoSinPublicar00001';
const JPEG = { contentType: 'image/jpeg' };
const contenido = new Uint8Array([1, 2, 3]);

const ABIERTO = 'trabajos/ana/trabajoAbierto000001';
const EN_CURSO = 'trabajos/ana/trabajoEnCurso000001';
const CANCELADO = 'trabajos/ana/trabajoCancelado0001';
const DIRECTO = 'trabajos/ana/trabajoDirecto000001';
const EN_REVISION = 'trabajos/ana/trabajoEnRevision001';
const OFICIO = 'oficios/beto/oficioDeBeto00000001';
const OFICIO_EN_REVISION = 'oficios/beto/oficioEnRevision0001';
/** Beto intenta colgarse del trabajo de Ana desde su propia carpeta. */
const AJENO = 'trabajos/beto/trabajoAbierto000001';

const CHAT = 'chats/trabajoAbierto000001_beto';
/** Con un reclamo abierto entre Ana y Beto. Eva administra. */
const EN_RECLAMO = 'trabajos/ana/trabajoReclamo000001';
const CHAT_EN_RECLAMO = 'chats/trabajoReclamo000001_beto';
/** Por revisar, de un envío anterior y ya aprobado. */
const CARNET = 'identidades/ana/envioDeAna0000000001/frente';
const CARNET_VIEJO = 'identidades/ana/envioDeAna0000000000/frente';
const CARNET_APROBADO = 'identidades/beto/envioDeBeto000000001/frente';
const CARNETS = [CARNET, CARNET_VIEJO, CARNET_APROBADO];
const CHAT_CERRADO = 'chats/trabajoAbierto000001_dani';

let entorno: RulesTestEnvironment;

beforeAll(async () => {
  // Las reglas de Storage consultan Firestore en el proyecto del emulador.
  entorno = await crearEntorno('fotos', 'demo-oficioya');
  await entorno.withSecurityRulesDisabled(async (admin) => {
    const db = admin.firestore();
    const trabajo = { clientId: 'ana', fotos: [FOTO] };
    await setDoc(doc(db, 'jobs/trabajoAbierto000001'), { ...trabajo, status: 'OPEN' });
    await setDoc(doc(db, 'jobs/trabajoCancelado0001'), { ...trabajo, status: 'CANCELLED' });
    await setDoc(doc(db, 'jobs/trabajoDirecto000001'), {
      ...trabajo,
      status: 'DIRECT_OFFER',
      workerId: 'beto',
    });
    await setDoc(doc(db, 'jobs/trabajoEnCurso000001'), {
      ...trabajo,
      status: 'IN_PROGRESS',
      workerId: 'beto',
    });
    await setDoc(doc(db, 'jobs/trabajoEnRevision001'), { ...trabajo, status: 'PENDING_REVIEW' });
    const oficio = { workerId: 'beto', fotos: [FOTO] };
    await setDoc(doc(db, 'services/oficioDeBeto00000001'), { ...oficio, status: 'OPEN' });
    await setDoc(doc(db, 'services/oficioEnRevision0001'), { ...oficio, status: 'PENDING_REVIEW' });
    await setDoc(doc(db, 'admins/eva'), {});
    await setDoc(doc(db, 'jobs/trabajoReclamo000001'), {
      ...trabajo,
      status: 'DISPUTED',
      workerId: 'beto',
    });
    await setDoc(doc(db, CHAT_EN_RECLAMO), {
      trabajoEstado: 'DISPUTED',
      postulacion: 'ACCEPTED',
      participantes: ['ana', 'beto'],
    });
    await setDoc(doc(db, 'identity/ana'), { status: 'PENDING', envioId: 'envioDeAna0000000001' });
    await setDoc(doc(db, 'identity/beto'), { status: 'APPROVED', envioId: 'envioDeBeto000000001' });
    const abierto = { trabajoEstado: 'OPEN', postulacion: 'APPLIED' };
    await setDoc(doc(db, CHAT), { ...abierto, participantes: ['ana', 'beto'] });
    await setDoc(doc(db, CHAT_CERRADO), {
      ...abierto,
      participantes: ['ana', 'dani'],
      postulacion: 'WITHDRAWN',
    });
    const rutas = [ABIERTO, EN_CURSO, EN_RECLAMO, CANCELADO, DIRECTO, EN_REVISION, OFICIO, OFICIO_EN_REVISION, AJENO].flatMap((carpeta) => [
      `${carpeta}/${FOTO}`,
      `${carpeta}/${SIN_PUBLICAR}`,
    ]);
    for (const ruta of [...rutas, ...CARNETS, `perfiles/ana/${FOTO}`, `${CHAT}/beto/${FOTO}`, `${CHAT_EN_RECLAMO}/beto/${FOTO}`]) {
      await uploadBytes(ref(admin.storage(), ruta), contenido, JPEG);
    }
  });
});

afterAll(() => entorno.cleanup());

const como = (uid: string) => entorno.authenticatedContext(uid).storage();
const visita = () => entorno.unauthenticatedContext().storage();
type Storage = ReturnType<typeof visita>;
const leer = (storage: Storage, ruta: string) => getBytes(ref(storage, ruta));
const subir = (storage: Storage, ruta: string, bytes = contenido, tipo = 'image/jpeg') =>
  uploadBytes(ref(storage, ruta), bytes, { contentType: tipo });

describe('ver fotos', () => {
  it('las de un trabajo abierto y de un oficio las ve cualquiera', async () => {
    await assertSucceeds(leer(visita(), `${ABIERTO}/${FOTO}`));
    await assertSucceeds(leer(visita(), `${OFICIO}/${FOTO}`));
  });

  it.each([
    ['un trabajo en curso', EN_CURSO],
    ['una contratación directa', DIRECTO],
  ])('las de %s, solo sus partes', async (_caso, carpeta) => {
    await assertSucceeds(leer(como('ana'), `${carpeta}/${FOTO}`));
    await assertSucceeds(leer(como('beto'), `${carpeta}/${FOTO}`));
    await assertFails(leer(como('carla'), `${carpeta}/${FOTO}`));
    await assertFails(leer(visita(), `${carpeta}/${FOTO}`));
  });

  it('las de un trabajo cancelado, solo su dueña', async () => {
    await assertSucceeds(leer(como('ana'), `${CANCELADO}/${FOTO}`));
    await assertFails(leer(como('beto'), `${CANCELADO}/${FOTO}`));
  });

  it.each([ABIERTO, OFICIO])('en %s no se ve una foto que no se publicó', async (carpeta) => {
    await assertFails(leer(como('carla'), `${carpeta}/${SIN_PUBLICAR}`));
  });

  it('nadie muestra fotos en el trabajo de otra persona', async () => {
    await assertFails(leer(como('carla'), `${AJENO}/${FOTO}`));
  });

  it('la administración ve las de un reclamo abierto, y ninguna otra privada', async () => {
    await assertSucceeds(leer(como('eva'), `${EN_RECLAMO}/${FOTO}`));
    await assertSucceeds(leer(como('eva'), `${CHAT_EN_RECLAMO}/beto/${FOTO}`));
    await assertFails(leer(como('eva'), `${EN_CURSO}/${FOTO}`));
    await assertFails(leer(como('eva'), `${CHAT}/beto/${FOTO}`));
    await assertFails(leer(como('carla'), `${EN_RECLAMO}/${FOTO}`));
    await assertFails(leer(como('carla'), `${CHAT_EN_RECLAMO}/beto/${FOTO}`));
    await assertFails(subir(como('eva'), `${CHAT_EN_RECLAMO}/eva/fotoNueva00000000001`));
  });

  it.each([
    ['trabajo', EN_REVISION, 'ana'],
    ['oficio', OFICIO_EN_REVISION, 'beto'],
  ])('las de un %s en revisión, solo su dueño y la administración', async (_c, carpeta, dueno) => {
    await assertSucceeds(leer(como(dueno), `${carpeta}/${FOTO}`));
    await assertSucceeds(leer(como('eva'), `${carpeta}/${FOTO}`));
    await assertFails(leer(como('carla'), `${carpeta}/${FOTO}`));
    await assertFails(leer(visita(), `${carpeta}/${FOTO}`));
  });

  it('la de perfil pide sesión', async () => {
    await assertSucceeds(leer(como('beto'), `perfiles/ana/${FOTO}`));
    await assertFails(leer(visita(), `perfiles/ana/${FOTO}`));
  });

  it('nadie lista carpetas', async () => {
    await assertFails(listAll(ref(como('ana'), ABIERTO)));
    await assertFails(listAll(ref(como('ana'), 'perfiles/ana')));
  });
});

describe.each([
  ['perfiles', 'perfiles/ana'],
  ['trabajos', ABIERTO],
  ['oficios', 'oficios/ana/oficioDeAna000000001'],
])('subir y borrar en %s', (_nombre, carpeta) => {
  it('solo en la carpeta propia', async () => {
    const ruta = `${carpeta}/fotoNueva00000000001`;
    await assertFails(subir(visita(), ruta));
    await assertFails(subir(como('beto'), ruta));
    await assertSucceeds(subir(como('ana'), ruta));
    // No se reemplaza una foto que ya existe.
    await assertFails(subir(como('ana'), ruta));
    await assertFails(deleteObject(ref(como('beto'), ruta)));
    await assertSucceeds(deleteObject(ref(como('ana'), ruta)));
  });

  it('solo imágenes JPEG de hasta 2 MB', async () => {
    const ruta = `${carpeta}/fotoNueva00000000002`;
    await assertFails(subir(como('ana'), ruta, contenido, 'text/html'));
    await assertFails(subir(como('ana'), ruta, contenido, 'image/svg+xml'));
    await assertFails(subir(como('ana'), ruta, new Uint8Array(2 * 1024 * 1024 + 1)));
    await assertFails(subir(como('ana'), `${carpeta}/nombre-raro.jpg`));
  });
});

describe('una foto ya publicada no se cambia por otra', () => {
  it.each([
    ['trabajo', ABIERTO, 'ana'],
    ['oficio', OFICIO, 'beto'],
  ])('en un %s', async (_caso, carpeta, dueno) => {
    await assertFails(deleteObject(ref(como(dueno), `${carpeta}/${FOTO}`)));
    await assertSucceeds(deleteObject(ref(como(dueno), `${carpeta}/${SIN_PUBLICAR}`)));
  });

  it('ni se sube después una que se dejó anotada y faltaba', async () => {
    await entorno.withSecurityRulesDisabled((admin) =>
      setDoc(doc(admin.firestore(), 'jobs/trabajoSinFoto000001'), {
        clientId: 'ana',
        fotos: [FOTO],
        status: 'OPEN',
      }),
    );
    await assertFails(subir(como('ana'), `trabajos/ana/trabajoSinFoto000001/${FOTO}`));
  });
});

describe('fotos de un chat', () => {
  it('las ven solo sus participantes', async () => {
    const ruta = `${CHAT}/beto/${FOTO}`;
    await assertSucceeds(leer(como('ana'), ruta));
    await assertSucceeds(leer(como('beto'), ruta));
    await assertFails(leer(como('carla'), ruta));
    await assertFails(leer(visita(), ruta));
    await assertFails(listAll(ref(como('ana'), `${CHAT}/beto`)));
  });

  it('cada participante sube en su carpeta y no se borran', async () => {
    const ruta = `${CHAT}/ana/fotoNueva00000000001`;
    await assertFails(subir(como('beto'), ruta));
    await assertFails(subir(como('carla'), `${CHAT}/carla/fotoNueva00000000001`));
    await assertFails(subir(como('ana'), ruta, contenido, 'text/html'));
    await assertSucceeds(subir(como('ana'), ruta));
    await assertFails(subir(como('ana'), ruta));
    await assertFails(deleteObject(ref(como('ana'), ruta)));
  });

  it('con el chat cerrado no se suben', async () => {
    await assertFails(subir(como('ana'), `${CHAT_CERRADO}/ana/fotoNueva00000000001`));
  });
});

describe('documentos de identidad', () => {
  it('los ve solo la administración, y solo mientras los revisa', async () => {
    await assertSucceeds(leer(como('eva'), CARNET));
    await assertFails(leer(como('eva'), CARNET_VIEJO));
    await assertFails(leer(como('eva'), CARNET_APROBADO));
    for (const storage of [como('ana'), como('beto'), visita()]) {
      await assertFails(leer(storage, CARNET));
    }
    await assertFails(listAll(ref(como('eva'), 'identidades/ana')));
  });

  it('nadie los sube ni los borra desde el navegador', async () => {
    for (const uid of ['ana', 'eva']) {
      await assertFails(subir(como(uid), 'identidades/ana/envioDeAna0000000001/selfie'));
      await assertFails(subir(como(uid), CARNET));
      await assertFails(deleteObject(ref(como(uid), CARNET)));
    }
  });
});
