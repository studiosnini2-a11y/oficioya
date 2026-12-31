import { deleteDoc, doc, Timestamp, updateDoc } from 'firebase/firestore';
import { describe, expect, it, vi } from 'vitest';
import {
  avisosDe,
  cambiar,
  comoServidor,
  escenario,
  escribir,
  espera,
  existe,
  FOTO,
  leer,
  nuevoId,
  OTRA_FOTO,
  persona,
  subir,
} from './ayudas.ts';

describe('cancelarTrabajo', () => {
  it('cancela el propio, y repetirlo no falla', async () => {
    const ana = await persona();
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'OPEN', monto: 30000 });
    await ana.cancelar({ trabajoId: id });
    const trabajo = await leer(`jobs/${id}`);
    expect(trabajo).toMatchObject({ status: 'CANCELLED', monto: 30000 });
    expect(trabajo?.canceladoEn).toBeTruthy();
    await ana.cancelar({ trabajoId: id });
  });

  it('nadie cancela un trabajo ajeno', async () => {
    const [ana, beto, visita] = await Promise.all([persona(), persona(), persona(false)]);
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'OPEN' });
    await expect(beto.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    await expect(visita.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/unauthenticated',
    });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });
  });

  it('no cancela un trabajo en curso ni acepta IDs raros', async () => {
    const ana = await persona();
    const id = nuevoId();
    await escribir(`jobs/${id}`, { clientId: ana.uid, status: 'IN_PROGRESS' });
    await expect(ana.cancelar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    for (const trabajoId of [undefined, 5, '../users/ana', `${id}/x`]) {
      await expect(ana.cancelar({ trabajoId })).rejects.toMatchObject({
        code: 'functions/invalid-argument',
      });
    }
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS' });
  });
});

describe('cambios de perfil', () => {
  it('copia nombre y foto en lo publicado, solo de esa persona, y borra la foto anterior', async () => {
    const [ana, trabajo, oficio, ajeno] = [nuevoId(), nuevoId(), nuevoId(), nuevoId()];
    await escribir(`users/${ana}`, { nombre: 'Ana', foto: FOTO });
    await escribir(`jobs/${trabajo}`, { clientId: ana, nombre: 'Ana', status: 'OPEN' });
    await escribir(`services/${oficio}`, { workerId: ana, nombre: 'Ana', foto: FOTO });
    await escribir(`services/${ajeno}`, { workerId: 'otra', nombre: 'Ana', foto: null });
    await subir(`perfiles/${ana}/${FOTO}`);

    await comoServidor((c) =>
      updateDoc(doc(c.firestore(), `users/${ana}`), { nombre: 'Ana Nueva', foto: OTRA_FOTO }),
    );
    await vi.waitFor(async () => {
      expect(await leer(`services/${oficio}`)).toMatchObject({ nombre: 'Ana Nueva', foto: OTRA_FOTO });
      expect(await leer(`jobs/${trabajo}`)).toEqual({
        clientId: ana,
        nombre: 'Ana Nueva',
        status: 'OPEN',
      });
      expect(await existe(`perfiles/${ana}/${FOTO}`)).toBe(false);
    }, espera);
    expect(await leer(`services/${ajeno}`)).toMatchObject({ nombre: 'Ana' });
  });
});

describe('fotos quitadas', () => {
  it.each([
    ['services', 'oficios', 'workerId'],
    ['jobs', 'trabajos', 'clientId'],
  ])('en %s se borra solo la que ya no se usa', async (coleccion, carpeta, campoDuenio) => {
    const [ana, id] = [nuevoId(), nuevoId()];
    await subir(`${carpeta}/${ana}/${id}/${FOTO}`);
    await subir(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`);
    await escribir(`${coleccion}/${id}`, { [campoDuenio]: ana, fotos: [FOTO, OTRA_FOTO] });
    await escribir(`${coleccion}/${id}`, { [campoDuenio]: ana, fotos: [OTRA_FOTO] });
    await vi.waitFor(
      async () => expect(await existe(`${carpeta}/${ana}/${id}/${FOTO}`)).toBe(false),
      espera,
    );
    expect(await existe(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`)).toBe(true);

    await comoServidor((c) => deleteDoc(doc(c.firestore(), `${coleccion}/${id}`)));
    await vi.waitFor(
      async () => expect(await existe(`${carpeta}/${ana}/${id}/${OTRA_FOTO}`)).toBe(false),
      espera,
    );
  });
});

describe('postular y retirar', () => {
  it('crea la postulación y el chat; repetir devuelve el mismo sin duplicar', async () => {
    const { ana, beto, id, chatDeBeto } = await escenario();
    const intentos = await Promise.all([1, 2, 3].map(() => beto.postular({ trabajoId: id })));
    expect(intentos.map(({ data }) => data.chatId)).toEqual(Array(3).fill(chatDeBeto));
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      jobId: id,
      clientId: ana.uid,
      clientNombre: 'Ana',
      clientFoto: FOTO,
      workerId: beto.uid,
      workerNombre: 'Beto',
      workerFoto: null,
      participantes: [ana.uid, beto.uid],
      postulacion: 'APPLIED',
      noLeidos: { [ana.uid]: 1, [beto.uid]: 0 },
    });
    expect(await leer(`jobs/${id}/proposals/${beto.uid}`)).toMatchObject({
      status: 'APPLIED',
      workerId: beto.uid,
      monto: 30000,
    });
    expect(await avisosDe(chatDeBeto)).toMatchObject([
      { autorId: beto.uid, texto: 'Postulación a "Reparar enchufe" por $30.000.' },
    ]);
  });

  it('nadie postula a su propio trabajo, sin sesión ni sin perfil', async () => {
    const { ana, id } = await escenario();
    const [visita, sinPerfil] = await Promise.all([persona(false), persona()]);
    await expect(ana.postular({ trabajoId: id })).rejects.toThrow(
      'No puedes postular a tu propio trabajo.',
    );
    await expect(visita.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/unauthenticated',
    });
    await expect(sinPerfil.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    await expect(ana.postular({ trabajoId: nuevoId() })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    expect(await leer(`chats/${id}_${ana.uid}`)).toBeUndefined();
  });

  it.each([
    ['cancelado', { status: 'CANCELLED' }],
    ['en curso', { status: 'IN_PROGRESS' }],
    ['con la fecha pasada', { fecha: Timestamp.fromMillis(Date.now() - 60_000) }],
  ])('no se postula a un trabajo %s', async (_caso, cambio) => {
    const { beto, id, chatDeBeto } = await escenario(cambio);
    await expect(beto.postular({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
    expect(await leer(`chats/${chatDeBeto}`)).toBeUndefined();
  });

  it('retirar deja un aviso y no toca a los demás; luego se puede volver', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await escenario();
    await Promise.all([beto.postular({ trabajoId: id }), carla.postular({ trabajoId: id })]);
    await beto.retirar({ trabajoId: id });
    await beto.retirar({ trabajoId: id });

    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      postulacion: 'WITHDRAWN',
      ultimo: { texto: 'Postulación retirada.', autorId: beto.uid },
      noLeidos: { [ana.uid]: 2, [beto.uid]: 0 },
    });
    expect(await leer(`jobs/${id}/proposals/${beto.uid}`)).toMatchObject({ status: 'WITHDRAWN' });
    expect(await leer(`chats/${id}_${carla.uid}`)).toMatchObject({ postulacion: 'APPLIED' });
    expect(await leer(`jobs/${id}/proposals/${carla.uid}`)).toMatchObject({ status: 'APPLIED' });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });

    await beto.postular({ trabajoId: id });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ postulacion: 'APPLIED' });
    expect(await avisosDe(chatDeBeto)).toHaveLength(3);
  });

  it('no se retira lo que no existe ni con el trabajo en curso', async () => {
    const { beto, carla, id } = await escenario();
    await beto.postular({ trabajoId: id });
    await expect(carla.retirar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/not-found',
    });
    await cambiar(`jobs/${id}`, { status: 'IN_PROGRESS' });
    await expect(beto.retirar({ trabajoId: id })).rejects.toMatchObject({
      code: 'functions/failed-precondition',
    });
  });

  it('el chat sigue los cambios de título, nombre y cancelación', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await escenario();
    await Promise.all([beto.postular({ trabajoId: id }), carla.postular({ trabajoId: id })]);
    await carla.retirar({ trabajoId: id });
    await cambiar(`jobs/${id}`, { titulo: 'Reparar dos enchufes' });
    await cambiar(`users/${beto.uid}`, { nombre: 'Beto Nuevo' });
    await cambiar(`users/${ana.uid}`, { foto: OTRA_FOTO });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        titulo: 'Reparar dos enchufes',
        workerNombre: 'Beto Nuevo',
        clientNombre: 'Ana',
        clientFoto: OTRA_FOTO,
      });
    }, espera);

    await ana.cancelar({ trabajoId: id });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        trabajoEstado: 'CANCELLED',
        ultimo: { texto: 'Trabajo cancelado.', autorId: ana.uid },
        noLeidos: { [beto.uid]: 1 },
      });
      // Quien ya se había retirado no recibe otro aviso.
      expect(await leer(`chats/${id}_${carla.uid}`)).toMatchObject({
        trabajoEstado: 'CANCELLED',
        ultimo: { texto: 'Postulación retirada.' },
      });
    }, espera);
  });
});
