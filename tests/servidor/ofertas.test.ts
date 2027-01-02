import { Timestamp } from 'firebase/firestore';
import { describe, expect, it, vi } from 'vitest';
import {
  avisosDe,
  cambiar,
  escenario,
  escribir,
  espera,
  leer,
  nuevoId,
  persona,
} from './ayudas.ts';

const DIA = 86_400_000;
const enUnDia = () => Date.now() + DIA;
const rechazo = (code: string) => ({ code: `functions/${code}` });

/** Beto y Carla postularon al trabajo de Ana. */
async function conPostulantes() {
  const todo = await escenario();
  const { beto, carla, id } = todo;
  await Promise.all([beto.postular({ trabajoId: id }), carla.postular({ trabajoId: id })]);
  return { ...todo, chatDeCarla: `${id}_${carla.uid}` };
}
type Escenario = Awaited<ReturnType<typeof conPostulantes>>;

const ofrecer = ({ ana, id }: Escenario, workerId: string, cambios: object = {}) =>
  ana.enviarOferta({ trabajoId: id, workerId, monto: 45000, fecha: enUnDia(), ...cambios });
const idOferta = async (chatId: string): Promise<string> =>
  (await leer(`chats/${chatId}`))?.oferta.id;

/** Beto ya aceptó. */
async function enCurso() {
  const todo = await conPostulantes();
  await ofrecer(todo, todo.beto.uid);
  const ofertaId = await idOferta(todo.chatDeBeto);
  await todo.beto.responderOferta({ trabajoId: todo.id, ofertaId, acepta: true });
  return { ...todo, ofertaId };
}

describe('enviarOferta', () => {
  it('guarda monto y fecha, avisa y no se duplica al repetir', async () => {
    const todo = await conPostulantes();
    const { ana, beto, chatDeBeto, chatDeCarla } = todo;
    const fecha = enUnDia();
    await ofrecer(todo, beto.uid, { fecha });
    await ofrecer(todo, beto.uid, { fecha });
    const chat = await leer(`chats/${chatDeBeto}`);
    expect(chat).toMatchObject({
      oferta: { monto: 45000, fecha: Timestamp.fromMillis(fecha), estado: 'SENT' },
      noLeidos: { [beto.uid]: 1 },
      ultimo: { autorId: ana.uid, texto: expect.stringMatching(/^Oferta: \$45\.000 para el /) },
    });
    expect(await avisosDe(chatDeBeto)).toHaveLength(2);
    expect((await leer(`chats/${chatDeCarla}`))?.oferta).toBeNull();
  });

  it('exige una fecha acordada que no haya pasado y un monto válido', async () => {
    const todo = await conPostulantes();
    const { beto, chatDeBeto } = todo;
    for (const fecha of [undefined, null, 'mañana', 1.5]) {
      await expect(ofrecer(todo, beto.uid, { fecha })).rejects.toMatchObject(
        rechazo('invalid-argument'),
      );
    }
    for (const fecha of [Date.now() - 60_000, Date.now() + 400 * DIA]) {
      await expect(ofrecer(todo, beto.uid, { fecha })).rejects.toMatchObject(
        rechazo('failed-precondition'),
      );
    }
    for (const monto of [undefined, -45000, 4999, 5000.5, '45000', 10_000_001]) {
      await expect(ofrecer(todo, beto.uid, { monto })).rejects.toMatchObject(
        rechazo('invalid-argument'),
      );
    }
    expect((await leer(`chats/${chatDeBeto}`))?.oferta).toBeNull();
  });

  it('solo la envía quien publicó, y a quien sigue postulando', async () => {
    const todo = await conPostulantes();
    const { ana, beto, carla, id } = todo;
    const datos = { trabajoId: id, monto: 45000, fecha: enUnDia() };
    const visita = await persona(false);
    await expect(beto.enviarOferta({ ...datos, workerId: beto.uid })).rejects.toMatchObject(
      rechazo('not-found'),
    );
    await expect(visita.enviarOferta({ ...datos, workerId: beto.uid })).rejects.toMatchObject(
      rechazo('unauthenticated'),
    );
    await expect(ana.enviarOferta({ ...datos, workerId: 'nadie' })).rejects.toMatchObject(
      rechazo('not-found'),
    );
    await expect(ana.enviarOferta({ ...datos, workerId: 'a/b' })).rejects.toMatchObject(
      rechazo('invalid-argument'),
    );
    await carla.retirar({ trabajoId: id });
    await expect(ofrecer(todo, carla.uid)).rejects.toMatchObject(rechazo('failed-precondition'));
  });
});

describe('responderOferta', () => {
  it('al aceptar, queda asignado y los demás se enteran sin saber a quién', async () => {
    const todo = await conPostulantes();
    const { beto, carla, id, chatDeBeto, chatDeCarla } = todo;
    await Promise.all([ofrecer(todo, beto.uid), ofrecer(todo, carla.uid)]);
    const ofertaId = await idOferta(chatDeBeto);
    await beto.responderOferta({ trabajoId: id, ofertaId, acepta: true });
    await beto.responderOferta({ trabajoId: id, ofertaId, acepta: true });

    expect(await leer(`jobs/${id}`)).toMatchObject({
      status: 'IN_PROGRESS',
      workerId: beto.uid,
      monto: 30000,
      acuerdo: { monto: 45000, fecha: expect.any(Timestamp) },
    });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      postulacion: 'ACCEPTED',
      trabajoEstado: 'IN_PROGRESS',
      oferta: { estado: 'ACCEPTED', monto: 45000 },
    });
    expect(await leer(`jobs/${id}/proposals/${beto.uid}`)).toMatchObject({ status: 'ACCEPTED' });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeCarla}`)).toMatchObject({
        postulacion: 'NOT_SELECTED',
        ultimo: { texto: 'El trabajo se asignó a otra persona.' },
      });
    }, espera);
    expect(await leer(`jobs/${id}/proposals/${carla.uid}`)).toMatchObject({
      status: 'NOT_SELECTED',
    });
    // Beto no recibe el aviso de los demás: postuló, oferta y aceptación.
    expect(await avisosDe(chatDeBeto)).toHaveLength(3);
  });

  it('si dos aceptan a la vez, solo una persona se queda con el trabajo', async () => {
    const todo = await conPostulantes();
    const { beto, carla, id, chatDeBeto, chatDeCarla } = todo;
    await Promise.all([ofrecer(todo, beto.uid), ofrecer(todo, carla.uid)]);
    const [deBeto, deCarla] = await Promise.all([idOferta(chatDeBeto), idOferta(chatDeCarla)]);
    const resultados = await Promise.allSettled([
      beto.responderOferta({ trabajoId: id, ofertaId: deBeto, acepta: true }),
      carla.responderOferta({ trabajoId: id, ofertaId: deCarla, acepta: true }),
    ]);
    expect(resultados.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    const ganadora = resultados[0].status === 'fulfilled' ? beto.uid : carla.uid;
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS', workerId: ganadora });
  });

  it('nadie acepta una oferta ajena, cambiada, retirada o vencida', async () => {
    const todo = await conPostulantes();
    const { ana, beto, carla, id, chatDeBeto } = todo;
    await ofrecer(todo, beto.uid);
    const primera = await idOferta(chatDeBeto);
    for (const otra of [ana, carla]) {
      await expect(
        otra.responderOferta({ trabajoId: id, ofertaId: primera, acepta: true }),
      ).rejects.toMatchObject(rechazo('not-found'));
    }

    await ofrecer(todo, beto.uid, { monto: 20000 });
    await expect(
      beto.responderOferta({ trabajoId: id, ofertaId: primera, acepta: true }),
    ).rejects.toThrow('La oferta cambió.');

    const segunda = await idOferta(chatDeBeto);
    await cambiar(`chats/${chatDeBeto}`, { 'oferta.fecha': Timestamp.fromMillis(Date.now() - 1000) });
    await expect(
      beto.responderOferta({ trabajoId: id, ofertaId: segunda, acepta: true }),
    ).rejects.toThrow('La fecha de esta oferta ya pasó.');

    await beto.retirar({ trabajoId: id });
    await expect(
      beto.responderOferta({ trabajoId: id, ofertaId: segunda, acepta: true }),
    ).rejects.toMatchObject(rechazo('not-found'));
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });
  });

  it('al rechazar sigue publicado y se puede ofrecer de nuevo', async () => {
    const todo = await conPostulantes();
    const { ana, beto, id, chatDeBeto } = todo;
    await ofrecer(todo, beto.uid);
    const ofertaId = await idOferta(chatDeBeto);
    await beto.responderOferta({ trabajoId: id, ofertaId, acepta: false });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      oferta: { estado: 'REJECTED' },
      postulacion: 'APPLIED',
      noLeidos: { [ana.uid]: 2 },
    });
    await expect(
      beto.responderOferta({ trabajoId: id, ofertaId, acepta: true }),
    ).rejects.toMatchObject(rechazo('failed-precondition'));
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'OPEN' });
    await ofrecer(todo, beto.uid);
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ oferta: { estado: 'SENT' } });
  });

  it('con el trabajo en curso no se ofrece, retira ni cancela', async () => {
    const todo = await enCurso();
    const { ana, beto, carla, id } = todo;
    for (const accion of [
      () => ofrecer(todo, beto.uid),
      () => ofrecer(todo, carla.uid),
      () => beto.retirar({ trabajoId: id }),
      () => ana.cancelar({ trabajoId: id }),
    ]) {
      await expect(accion()).rejects.toMatchObject(rechazo('failed-precondition'));
    }
  });
});

describe('marcarRealizado', () => {
  it('se completa solo cuando lo marcan los dos', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await enCurso();
    await expect(carla.marcarRealizado({ trabajoId: id })).rejects.toMatchObject(
      rechazo('not-found'),
    );
    await beto.marcarRealizado({ trabajoId: id });
    await beto.marcarRealizado({ trabajoId: id });
    expect(await leer(`jobs/${id}`)).toMatchObject({
      status: 'IN_PROGRESS',
      realizadoPor: [beto.uid],
    });
    await ana.marcarRealizado({ trabajoId: id });
    await ana.marcarRealizado({ trabajoId: id });
    expect(await leer(`jobs/${id}`)).toMatchObject({
      status: 'COMPLETED',
      completadoEn: expect.any(Timestamp),
    });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      trabajoEstado: 'COMPLETED',
      realizadoPor: [beto.uid, ana.uid],
      ultimo: { texto: 'Ambos marcaron el trabajo como realizado. Ya se pueden calificar.' },
    });
  });

  it('los dos a la vez también lo completan', async () => {
    const { ana, beto, id } = await enCurso();
    await Promise.all([
      ana.marcarRealizado({ trabajoId: id }),
      beto.marcarRealizado({ trabajoId: id }),
    ]);
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'COMPLETED' });
  });

  it('no se marca antes de aceptar una oferta', async () => {
    const { ana, id } = await conPostulantes();
    await expect(ana.marcarRealizado({ trabajoId: id })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
  });
});

describe('contratarDirecto', () => {
  async function conOficio() {
    const [ana, beto, carla] = await Promise.all([persona(), persona(), persona()]);
    const [oficioId, id] = [nuevoId(), nuevoId()];
    await escribir(`users/${ana.uid}`, { nombre: 'Ana', verified: true });
    await escribir(`users/${beto.uid}`, { nombre: 'Beto', verified: true });
    await escribir(`users/${carla.uid}`, { nombre: 'Carla', verified: true });
    await escribir(`services/${oficioId}`, {
      status: 'OPEN',
      workerId: beto.uid,
      nombre: 'Beto',
      foto: null,
      categoria: 'Gasfitería',
      fotos: [],
    });
    const datos = {
      trabajoId: id,
      oficioId,
      titulo: 'Cambiar la llave',
      descripcion: 'Gotea desde ayer en el baño.',
      comuna: 'Macul',
      monto: 25000,
      fecha: enUnDia(),
      fotos: [],
    };
    return { ana, beto, carla, id, datos, chatId: `${id}_${beto.uid}` };
  }

  it('crea el trabajo reservado y el chat con la oferta; repetir no duplica', async () => {
    const { ana, beto, id, datos, chatId } = await conOficio();
    expect((await ana.contratarDirecto(datos)).data.chatId).toBe(chatId);
    expect((await ana.contratarDirecto(datos)).data.chatId).toBe(chatId);
    expect(await leer(`jobs/${id}`)).toMatchObject({
      status: 'DIRECT_OFFER',
      clientId: ana.uid,
      workerId: beto.uid,
      nombre: 'Ana',
      categoria: 'Gasfitería',
      monto: 25000,
    });
    expect(await leer(`chats/${chatId}`)).toMatchObject({
      participantes: [ana.uid, beto.uid],
      postulacion: 'INVITED',
      oferta: { estado: 'SENT', monto: 25000 },
      noLeidos: { [ana.uid]: 0, [beto.uid]: 1 },
    });
    expect(await avisosDe(chatId)).toHaveLength(1);
  });

  it('nadie más puede postular ni aceptar; el contratado sí', async () => {
    const { ana, beto, carla, id, datos, chatId } = await conOficio();
    await ana.contratarDirecto(datos);
    const ofertaId = await idOferta(chatId);
    await expect(carla.postular({ trabajoId: id })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    await expect(
      carla.responderOferta({ trabajoId: id, ofertaId, acepta: true }),
    ).rejects.toMatchObject(rechazo('not-found'));
    await beto.responderOferta({ trabajoId: id, ofertaId, acepta: true });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS', workerId: beto.uid });
  });

  it('tras un rechazo se puede ofrecer de nuevo o cancelar', async () => {
    const { ana, beto, id, datos, chatId } = await conOficio();
    await ana.contratarDirecto(datos);
    await beto.responderOferta({
      trabajoId: id,
      ofertaId: await idOferta(chatId),
      acepta: false,
    });
    await ana.enviarOferta({ trabajoId: id, workerId: beto.uid, monto: 30000, fecha: enUnDia() });
    const ofertaId = await idOferta(chatId);
    await ana.cancelar({ trabajoId: id });
    await expect(
      beto.responderOferta({ trabajoId: id, ofertaId, acepta: true }),
    ).rejects.toMatchObject(rechazo('failed-precondition'));
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatId}`)).toMatchObject({
        trabajoEstado: 'CANCELLED',
        ultimo: { texto: 'Trabajo cancelado.' },
      });
    }, espera);
  });

  it('rechaza lo que no corresponde', async () => {
    const { ana, beto, carla, id, datos } = await conOficio();
    const visita = await persona(false);
    const casos: [() => Promise<unknown>, string][] = [
      [() => visita.contratarDirecto(datos), 'unauthenticated'],
      [() => beto.contratarDirecto(datos), 'failed-precondition'],
      [() => ana.contratarDirecto({ ...datos, oficioId: nuevoId() }), 'failed-precondition'],
      [() => ana.contratarDirecto({ ...datos, fecha: Date.now() - 1000 }), 'failed-precondition'],
      [() => ana.contratarDirecto({ ...datos, fecha: null }), 'invalid-argument'],
      [() => ana.contratarDirecto({ ...datos, monto: -1 }), 'invalid-argument'],
      [() => ana.contratarDirecto({ ...datos, comuna: 'Atlantis' }), 'invalid-argument'],
      [() => ana.contratarDirecto({ ...datos, fotos: ['../x'] }), 'invalid-argument'],
    ];
    for (const [caso, codigo] of casos) {
      await expect(caso()).rejects.toMatchObject(rechazo(codigo));
    }
    expect(await leer(`jobs/${id}`)).toBeUndefined();

    // Con el ID de un trabajo ajeno no se obtiene su chat ni se modifica.
    await ana.contratarDirecto(datos);
    await expect(carla.contratarDirecto(datos)).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    expect(await leer(`jobs/${id}`)).toMatchObject({ clientId: ana.uid });
  });
});
