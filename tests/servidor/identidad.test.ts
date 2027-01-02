import { Timestamp } from 'firebase/firestore';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  cambiar,
  escenario,
  escribir,
  espera,
  existe,
  leer,
  nuevoId,
  persona,
} from './ayudas.ts';

const MOTIVO = 'La foto del carnet está borrosa.';
/** Solo el comienzo de un JPEG: el servidor no mira el resto. */
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64');
const fotos = { frente: JPEG, reverso: JPEG, selfie: JPEG };
const rechazo = (code: string) => ({ code: `functions/${code}` });
const enUnDia = () => Date.now() + 86_400_000;

function rutFicticio() {
  // Entre 40 y 50 millones: aún no se asignan a personas.
  const numeros = String(40_000_000 + Math.floor(Math.random() * 9_999_999));
  const suma = [...numeros].reverse().reduce((s, c, i) => s + Number(c) * (2 + (i % 6)), 0);
  const resto = 11 - (suma % 11);
  return `${numeros}-${resto === 11 ? 0 : resto === 10 ? 'K' : resto}`;
}
const envio = (cambios: object = {}) => ({
  envioId: nuevoId(),
  rut: rutFicticio(),
  consentimiento: '2026-12-31',
  fotos,
  ...cambios,
});
type Persona = Awaited<ReturnType<typeof persona>>;

let eva: Persona;
beforeAll(async () => {
  eva = await persona();
  await escribir(`admins/${eva.uid}`, {});
});

async function conPerfil(nombre = 'Ana') {
  const alguien = await persona();
  await escribir(`users/${alguien.uid}`, { nombre });
  return alguien;
}
async function conEnvio(cambios: object = {}) {
  const ana = await conPerfil();
  const datos = envio(cambios);
  await ana.enviarIdentidad(datos);
  const base = { personaId: ana.uid, envioId: datos.envioId };
  return {
    ana,
    datos,
    carpeta: `identidades/${ana.uid}/${datos.envioId}`,
    aprobar: { ...base, decision: 'aprobar', nombre: 'Ana' },
    rechazar: { ...base, decision: 'rechazar', motivo: MOTIVO },
  };
}
const seBorraron = (carpeta: string) =>
  vi.waitFor(async () => {
    for (const documento of ['frente', 'reverso', 'selfie']) {
      expect(await existe(`${carpeta}/${documento}`)).toBe(false);
    }
  }, espera);

describe('enviarIdentidad', () => {
  it('guarda el RUT y las fotos en revisión, sin verificar; repetir no falla', async () => {
    const { ana, datos, carpeta } = await conEnvio();
    await ana.enviarIdentidad(datos);
    expect(await leer(`identity/${ana.uid}`)).toMatchObject({
      uid: ana.uid,
      envioId: datos.envioId,
      nombre: 'Ana',
      rut: datos.rut,
      status: 'PENDING',
      consentimiento: { version: '2026-12-31', en: expect.any(Timestamp) },
    });
    for (const documento of ['frente', 'reverso', 'selfie']) {
      expect(await existe(`${carpeta}/${documento}`)).toBe(true);
    }
    expect((await leer(`users/${ana.uid}`))?.verified).toBeUndefined();
  });

  it('no acepta datos incompletos ni archivos que no sean fotos', async () => {
    const ana = await conPerfil();
    for (const cambios of [
      { rut: '45000001-6' },
      { rut: '99999999-9' },
      // Válido, pero podría ser de alguien: por ahora solo se aceptan inventados.
      { rut: '12345678-5' },
      { rut: '45.000.001-9' },
      { consentimiento: undefined },
      { consentimiento: true },
      { fotos: { ...fotos, selfie: undefined } },
      { fotos: { ...fotos, frente: PNG } },
      { fotos: { ...fotos, frente: 'no es base64' } },
      { fotos: { ...fotos, frente: Buffer.alloc(2 * 1024 * 1024 + 9, 0xff).toString('base64') } },
      { envioId: '../otra' },
    ]) {
      await expect(ana.enviarIdentidad(envio(cambios))).rejects.toMatchObject(
        rechazo('invalid-argument'),
      );
    }
    const visita = await persona(false);
    await expect(visita.enviarIdentidad(envio())).rejects.toMatchObject(rechazo('unauthenticated'));
    expect(await leer(`identity/${ana.uid}`)).toBeUndefined();
  });

  it('sin perfil no guarda nada, tampoco las fotos', async () => {
    const nadie = await persona();
    const datos = envio();
    await expect(nadie.enviarIdentidad(datos)).rejects.toThrow('Completa tu perfil');
    expect(await existe(`identidades/${nadie.uid}/${datos.envioId}/frente`)).toBe(false);
  });

  it('con uno en revisión no se envía otro', async () => {
    const { ana, datos } = await conEnvio();
    await expect(ana.enviarIdentidad(envio())).rejects.toThrow('Ya enviaste tus documentos');
    expect(await leer(`identity/${ana.uid}`)).toMatchObject({ envioId: datos.envioId });
  });
});

describe('revisarIdentidad', () => {
  it('aprobar verifica a la persona y borra las fotos; repetir no falla', async () => {
    const { ana, aprobar, datos, carpeta } = await conEnvio();
    await eva.revisarIdentidad(aprobar);
    await eva.revisarIdentidad(aprobar);
    expect(await leer(`users/${ana.uid}`)).toMatchObject({ nombre: 'Ana', verified: true });
    expect(await leer(`identity/${ana.uid}`)).toMatchObject({
      status: 'APPROVED',
      rut: datos.rut,
      revisadoPor: eva.uid,
    });
    await seBorraron(carpeta);
    await expect(ana.enviarIdentidad(envio())).rejects.toThrow('ya está verificada');
  });

  it('nadie más decide, ni sobre lo suyo', async () => {
    const { ana, aprobar } = await conEnvio();
    const visita = await persona(false);
    await expect(ana.revisarIdentidad(aprobar)).rejects.toMatchObject(rechazo('permission-denied'));
    await expect(visita.revisarIdentidad(aprobar)).rejects.toMatchObject(rechazo('unauthenticated'));
    expect((await leer(`users/${ana.uid}`))?.verified).toBeUndefined();
  });

  it('rechazar exige motivo, borra las fotos y permite enviar de nuevo', async () => {
    const { ana, aprobar, rechazar, carpeta } = await conEnvio();
    await expect(eva.revisarIdentidad({ ...rechazar, motivo: 'Corto' })).rejects.toMatchObject(
      rechazo('invalid-argument'),
    );
    await eva.revisarIdentidad(rechazar);
    expect(await leer(`identity/${ana.uid}`)).toMatchObject({
      status: 'REJECTED',
      motivoRevision: MOTIVO,
    });
    await seBorraron(carpeta);
    await expect(eva.revisarIdentidad(aprobar)).rejects.toThrow('ya se revisaron');

    const nuevo = envio();
    await ana.enviarIdentidad(nuevo);
    // La decisión sobre el envío anterior no vale para este.
    await expect(eva.revisarIdentidad(aprobar)).rejects.toThrow('documentos nuevos');
    await expect(eva.revisarIdentidad(rechazar)).rejects.toThrow('documentos nuevos');
    expect(await existe(`identidades/${ana.uid}/${nuevo.envioId}/frente`)).toBe(true);
  });

  it('no aprueba si el nombre cambió mientras se revisaba', async () => {
    const { ana, aprobar } = await conEnvio();
    await cambiar(`users/${ana.uid}`, { nombre: 'Otro Nombre' });
    await expect(eva.revisarIdentidad(aprobar)).rejects.toThrow('cambió su nombre');
    await vi.waitFor(async () => {
      expect(await leer(`identity/${ana.uid}`)).toMatchObject({ nombre: 'Otro Nombre' });
    }, espera);
    await eva.revisarIdentidad({ ...aprobar, nombre: 'Otro Nombre' });
    expect(await leer(`users/${ana.uid}`)).toMatchObject({ verified: true });
  });

  it('un RUT verifica una sola cuenta, aunque se aprueben a la vez', async () => {
    const rut = rutFicticio();
    const [una, otra] = await Promise.all([conEnvio({ rut }), conEnvio({ rut })]);
    const resultados = await Promise.allSettled([
      eva.revisarIdentidad(una.aprobar),
      eva.revisarIdentidad(otra.aprobar),
    ]);
    expect(resultados.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    const perfiles = await Promise.all([una, otra].map(({ ana }) => leer(`users/${ana.uid}`)));
    expect(perfiles.filter((p) => p?.verified)).toHaveLength(1);
  });

  it('se puede quitar una verificación ya dada', async () => {
    const { ana, aprobar, rechazar } = await conEnvio();
    await eva.revisarIdentidad(aprobar);
    await eva.revisarIdentidad(rechazar);
    expect(await leer(`users/${ana.uid}`)).toMatchObject({ verified: false });
    expect(await leer(`identity/${ana.uid}`)).toMatchObject({ status: 'REJECTED' });
  });
});

describe('sin identidad verificada', () => {
  const quitar = (uid: string) => cambiar(`users/${uid}`, { verified: false });

  it('no se postula, ni a un trabajo de alguien sin verificar', async () => {
    const { ana, beto, id } = await escenario();
    await quitar(beto.uid);
    await expect(beto.postular({ trabajoId: id })).rejects.toThrow('Verifica tu identidad');
    await cambiar(`users/${beto.uid}`, { verified: true });
    await quitar(ana.uid);
    await expect(beto.postular({ trabajoId: id })).rejects.toThrow('La otra persona');
    expect(await leer(`chats/${id}_${beto.uid}`)).toBeUndefined();
  });

  it('no se ofrece ni se acepta, pero sí se rechaza', async () => {
    const { ana, beto, id, chatDeBeto } = await escenario();
    await beto.postular({ trabajoId: id });
    const oferta = { trabajoId: id, workerId: beto.uid, monto: 45000, fecha: enUnDia() };
    await quitar(ana.uid);
    await expect(ana.enviarOferta(oferta)).rejects.toThrow('Verifica tu identidad');
    await cambiar(`users/${ana.uid}`, { verified: true });
    await ana.enviarOferta(oferta);
    const ofertaId: string = (await leer(`chats/${chatDeBeto}`))?.oferta.id;
    const respuesta = { trabajoId: id, ofertaId, acepta: true };
    await quitar(beto.uid);
    await expect(beto.responderOferta(respuesta)).rejects.toThrow('Verifica tu identidad');
    await cambiar(`users/${beto.uid}`, { verified: true });
    await quitar(ana.uid);
    await expect(beto.responderOferta(respuesta)).rejects.toThrow('La otra persona');
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });
    await quitar(beto.uid);
    await beto.responderOferta({ ...respuesta, acepta: false });
  });

  it('no se contrata directo', async () => {
    const { ana, beto } = await escenario();
    const oficioId = nuevoId();
    await escribir(`services/${oficioId}`, {
      workerId: beto.uid,
      nombre: 'Beto',
      categoria: 'Pintura',
      status: 'OPEN',
    });
    const datos = {
      trabajoId: nuevoId(),
      oficioId,
      titulo: 'Pintar una pieza',
      descripcion: 'Una pieza de doce metros.',
      comuna: 'Macul',
      fotos: [],
      monto: 45000,
      fecha: enUnDia(),
    };
    await quitar(ana.uid);
    await expect(ana.contratarDirecto(datos)).rejects.toThrow('Verifica tu identidad');
    await cambiar(`users/${ana.uid}`, { verified: true });
    await quitar(beto.uid);
    await expect(ana.contratarDirecto(datos)).rejects.toThrow('La otra persona');
  });

  it('la administración no aprueba lo que publicó, pero sí lo puede rechazar', async () => {
    const actualizadoEn = Timestamp.fromMillis(1_790_000_000_000);
    const { ana, id } = await escenario({ status: 'PENDING_REVIEW', actualizadoEn });
    await quitar(ana.uid);
    const datos = { tipo: 'trabajo', id, version: actualizadoEn.toMillis() };
    await expect(eva.revisar({ ...datos, decision: 'aprobar' })).rejects.toThrow('aún no verifica');
    await eva.revisar({ ...datos, decision: 'rechazar', motivo: MOTIVO });
  });

  it('un trabajo en curso se termina y se califica igual', async () => {
    const { ana, beto, id, chatDeBeto } = await escenario({ categoria: 'Pintura' });
    await beto.postular({ trabajoId: id });
    await ana.enviarOferta({ trabajoId: id, workerId: beto.uid, monto: 45000, fecha: enUnDia() });
    const ofertaId: string = (await leer(`chats/${chatDeBeto}`))?.oferta.id;
    await beto.responderOferta({ trabajoId: id, ofertaId, acepta: true });
    await Promise.all([quitar(ana.uid), quitar(beto.uid)]);
    await ana.marcarRealizado({ trabajoId: id });
    await beto.marcarRealizado({ trabajoId: id });
    await ana.calificar({ trabajoId: id, nota: 5, comentario: '' });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'COMPLETED' });
  });
});
