import { Timestamp } from 'firebase/firestore';
import { describe, expect, it, vi } from 'vitest';
import { avisosDe, cambiar, escenario, escribir, espera, leer, persona } from './ayudas.ts';

const rechazo = (code: string) => ({ code: `functions/${code}` });

/** Beto ya aceptó el trabajo de Ana. Dani administra. */
async function enCurso(estado: 'IN_PROGRESS' | 'COMPLETED' = 'IN_PROGRESS') {
  const acuerdo = { monto: 45000, fecha: Timestamp.fromMillis(Date.now() + 86_400_000) };
  const todo = await escenario({ status: estado, acuerdo, categoria: 'Electricidad' });
  const { ana, beto, id, chatDeBeto } = todo;
  const dani = await persona();
  await escribir(`admins/${dani.uid}`, {});
  await cambiar(`jobs/${id}`, { workerId: beto.uid });
  await escribir(`chats/${chatDeBeto}`, {
    jobId: id,
    clientId: ana.uid,
    clientNombre: 'Ana',
    clientFoto: null,
    workerId: beto.uid,
    workerNombre: 'Beto',
    workerFoto: null,
    participantes: [ana.uid, beto.uid],
    titulo: 'Reparar enchufe',
    trabajoEstado: estado,
    postulacion: 'ACCEPTED',
    noLeidos: { [ana.uid]: 0, [beto.uid]: 0 },
  });
  return { ...todo, dani };
}

const MOTIVO = 'No llegó a la hora acordada.';
const RECLAMO = { motivo: 'No llegó', detalle: 'Esperé dos horas y no apareció.' };
const DECISION = {
  resultado: 'CANCELLED',
  califican: 'ambos',
  explicacion: 'El chat muestra que no llegó.',
};

describe('calificar', () => {
  it('guarda cada nota una sola vez y calcula el promedio por rol', async () => {
    const { ana, beto, id, chatDeBeto } = await enCurso('COMPLETED');
    await cambiar(`users/${beto.uid}`, {
      calificaciones: { trabajador: { suma: 8, cantidad: 2, promedio: 4 } },
    });
    const datos = { trabajoId: id, nota: 5, comentario: ' Muy puntual. ' };
    await ana.calificar(datos);
    // Un reintento de lo mismo no suma dos veces; cambiar la nota no se puede.
    await ana.calificar(datos);
    await expect(ana.calificar({ ...datos, nota: 1 })).rejects.toThrow('Ya calificaste este trabajo.');
    await beto.calificar({ trabajoId: id, nota: 3, comentario: '' });

    expect(await leer(`reviews/${id}_${ana.uid}`)).toMatchObject({
      autorId: ana.uid,
      autorNombre: 'Ana',
      paraId: beto.uid,
      paraRol: 'trabajador',
      nota: 5,
      comentario: 'Muy puntual.',
      categoria: 'Electricidad',
    });
    expect((await leer(`users/${beto.uid}`))?.calificaciones).toEqual({
      trabajador: { suma: 13, cantidad: 3, promedio: 4.3 },
    });
    expect((await leer(`users/${ana.uid}`))?.calificaciones).toEqual({
      empleador: { suma: 3, cantidad: 1, promedio: 3 },
    });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      calificadoPor: [ana.uid, beto.uid],
      noLeidos: { [ana.uid]: 1, [beto.uid]: 1 },
    });
    expect(await avisosDe(chatDeBeto)).toHaveLength(2);

    await cambiar(`users/${ana.uid}`, { nombre: 'Ana María' });
    await vi.waitFor(async () => {
      expect((await leer(`reviews/${id}_${ana.uid}`))?.autorNombre).toBe('Ana María');
    }, espera);
  });

  it('dos notas a la misma persona al mismo tiempo cuentan las dos', async () => {
    const [uno, dos] = await Promise.all([enCurso('COMPLETED'), enCurso('COMPLETED')]);
    // El segundo trabajo también lo hizo Beto, el del primero.
    await cambiar(`jobs/${dos.id}`, { workerId: uno.beto.uid });
    await escribir(`chats/${dos.id}_${uno.beto.uid}`, { noLeidos: {} });
    await Promise.all([
      uno.ana.calificar({ trabajoId: uno.id, nota: 5, comentario: '' }),
      dos.ana.calificar({ trabajoId: dos.id, nota: 2, comentario: '' }),
    ]);
    expect((await leer(`users/${uno.beto.uid}`))?.calificaciones.trabajador).toEqual({
      suma: 7,
      cantidad: 2,
      promedio: 3.5,
    });
  });

  it('solo las partes, con el trabajo realizado y una nota válida', async () => {
    const { ana, carla, id } = await enCurso();
    const datos = { trabajoId: id, nota: 5, comentario: '' };
    await expect(ana.calificar(datos)).rejects.toMatchObject(rechazo('failed-precondition'));
    await cambiar(`jobs/${id}`, { status: 'COMPLETED' });
    const visita = await persona(false);
    await expect(carla.calificar(datos)).rejects.toMatchObject(rechazo('not-found'));
    await expect(visita.calificar(datos)).rejects.toMatchObject(rechazo('unauthenticated'));
    for (const cambio of [
      { nota: 0 },
      { nota: 6 },
      { nota: 4.5 },
      { nota: '5' },
      { comentario: 'a'.repeat(501) },
    ]) {
      await expect(ana.calificar({ ...datos, ...cambio })).rejects.toMatchObject(
        rechazo('invalid-argument'),
      );
    }
    expect(await leer(`reviews/${id}_${ana.uid}`)).toBeUndefined();
  });
});

describe('cancelarEnCurso', () => {
  it.each(['ana', 'beto'] as const)('%s puede cancelar y la otra parte se entera', async (quien) => {
    const todo = await enCurso();
    const { ana, beto, carla, id, chatDeBeto } = todo;
    const otra = quien === 'ana' ? beto : ana;
    const datos = { trabajoId: id, motivo: MOTIVO };
    await expect(carla.cancelarEnCurso(datos)).rejects.toMatchObject(rechazo('not-found'));
    await expect(ana.cancelarEnCurso({ trabajoId: id, motivo: 'no' })).rejects.toMatchObject(
      rechazo('invalid-argument'),
    );
    await todo[quien].cancelarEnCurso(datos);
    await todo[quien].cancelarEnCurso(datos);
    expect(await leer(`jobs/${id}`)).toMatchObject({
      status: 'CANCELLED',
      canceladoPor: todo[quien].uid,
      motivoCancelacion: MOTIVO,
    });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      trabajoEstado: 'CANCELLED',
      canceladoPor: todo[quien].uid,
      noLeidos: { [otra.uid]: 1 },
    });
    expect(await avisosDe(chatDeBeto)).toHaveLength(1);
    await expect(
      otra.calificar({ trabajoId: id, nota: 1, comentario: '' }),
    ).rejects.toMatchObject(rechazo('failed-precondition'));
  });

  it('no se puede si alguien ya lo marcó como realizado', async () => {
    const { ana, beto, id } = await enCurso();
    await beto.marcarRealizado({ trabajoId: id });
    await expect(ana.cancelarEnCurso({ trabajoId: id, motivo: MOTIVO })).rejects.toThrow(
      'Ya se marcó como realizado.',
    );
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS' });
  });
});

describe('reclamos', () => {
  it('al abrirlo, nadie cierra el trabajo por su cuenta y hay uno solo', async () => {
    const { ana, beto, carla, id, chatDeBeto } = await enCurso();
    await expect(carla.abrirReclamo({ trabajoId: id, ...RECLAMO })).rejects.toMatchObject(
      rechazo('not-found'),
    );
    await expect(
      ana.abrirReclamo({ trabajoId: id, ...RECLAMO, motivo: 'Inventado' }),
    ).rejects.toMatchObject(rechazo('invalid-argument'));
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    expect(await leer(`disputes/${id}`)).toMatchObject({
      chatId: chatDeBeto,
      participantes: [ana.uid, beto.uid],
      abiertoPor: ana.uid,
      estado: 'OPEN',
      acuerdo: { monto: 45000 },
      ...RECLAMO,
    });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'DISPUTED' });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ trabajoEstado: 'DISPUTED' });
    expect(await avisosDe(chatDeBeto)).toHaveLength(1);
    for (const accion of [
      () => ana.marcarRealizado({ trabajoId: id }),
      () => beto.marcarRealizado({ trabajoId: id }),
      () => ana.cancelarEnCurso({ trabajoId: id, motivo: MOTIVO }),
      () => ana.cancelar({ trabajoId: id }),
      () => beto.abrirReclamo({ trabajoId: id, ...RECLAMO }),
      () => ana.calificar({ trabajoId: id, nota: 1, comentario: '' }),
    ]) {
      await expect(accion()).rejects.toMatchObject(rechazo('failed-precondition'));
    }
  });

  it('solo la administración lo resuelve, una vez, y avisa a ambas partes', async () => {
    const { ana, beto, dani, id, chatDeBeto } = await enCurso();
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    const datos = { trabajoId: id, ...DECISION, resultado: 'COMPLETED' };
    for (const quien of [ana, beto]) {
      await expect(quien.resolverReclamo(datos)).rejects.toMatchObject(rechazo('permission-denied'));
    }
    await dani.resolverReclamo(datos);
    await dani.resolverReclamo(datos);
    await expect(dani.resolverReclamo({ ...datos, ...DECISION })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    expect(await leer(`disputes/${id}`)).toMatchObject({
      estado: 'RESOLVED',
      resolucion: { resultado: 'COMPLETED', porId: dani.uid },
    });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'COMPLETED' });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      trabajoEstado: 'COMPLETED',
      noLeidos: { [ana.uid]: 1, [beto.uid]: 2 },
    });
    expect(await avisosDe(chatDeBeto)).toHaveLength(2);
    await beto.calificar({ trabajoId: id, nota: 4, comentario: '' });
  });

  it.each([
    ['CANCELLED', 'empleador', true, false],
    ['CANCELLED', 'trabajador', false, true],
    ['CANCELLED', 'ambos', true, true],
    ['COMPLETED', 'ninguno', false, false],
  ])('resuelto %s, califica: %s', async (resultado, califican, puedeAna, puedeBeto) => {
    const { ana, beto, dani, id, chatDeBeto } = await enCurso();
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    await dani.resolverReclamo({ trabajoId: id, ...DECISION, resultado, califican });
    const permitidos = [...(puedeAna ? [ana.uid] : []), ...(puedeBeto ? [beto.uid] : [])];
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ puedenCalificar: permitidos });
    for (const [quien, puede] of [
      [ana, puedeAna],
      [beto, puedeBeto],
    ] as const) {
      const intento = quien.calificar({ trabajoId: id, nota: 2, comentario: '' });
      if (puede) await intento;
      else await expect(intento).rejects.toThrow('decidió que no calificas');
      expect((await leer(`reviews/${id}_${quien.uid}`)) !== undefined).toBe(puede);
    }
  });

  it('exige decidir quién califica', async () => {
    const { ana, dani, id } = await enCurso();
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    for (const califican of [undefined, 'todos', ana.uid]) {
      await expect(
        dani.resolverReclamo({ trabajoId: id, ...DECISION, califican }),
      ).rejects.toMatchObject(rechazo('invalid-argument'));
    }
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'DISPUTED' });
  });

  it('nadie resuelve un reclamo propio, aunque administre', async () => {
    const { ana, id } = await enCurso();
    await escribir(`admins/${ana.uid}`, {});
    await ana.abrirReclamo({ trabajoId: id, ...RECLAMO });
    await expect(ana.resolverReclamo({ trabajoId: id, ...DECISION })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'DISPUTED' });
  });

  it('si la otra parte canceló, se puede reclamar; quien canceló no', async () => {
    const { ana, beto, dani, id, chatDeBeto } = await enCurso();
    await ana.cancelarEnCurso({ trabajoId: id, motivo: MOTIVO });
    await expect(ana.abrirReclamo({ trabajoId: id, ...RECLAMO })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    await beto.abrirReclamo({ trabajoId: id, ...RECLAMO });
    expect(await leer(`disputes/${id}`)).toMatchObject({ canceladoPor: ana.uid });
    await dani.resolverReclamo({ trabajoId: id, ...DECISION });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
      trabajoEstado: 'CANCELLED',
      conReclamo: true,
    });
    // Resuelto es definitivo.
    await expect(beto.abrirReclamo({ trabajoId: id, ...RECLAMO, motivo: 'Otro' })).rejects.toThrow(
      'Este trabajo ya tiene un reclamo.',
    );
  });

  it('un trabajo que nadie aceptó o ya realizado no admite reclamos', async () => {
    const { ana, id } = await enCurso('COMPLETED');
    await expect(ana.abrirReclamo({ trabajoId: id, ...RECLAMO })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    await cambiar(`jobs/${id}`, { status: 'CANCELLED' });
    await expect(ana.abrirReclamo({ trabajoId: id, ...RECLAMO })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
  });
});
