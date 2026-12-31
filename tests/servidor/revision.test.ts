import { Timestamp } from 'firebase/firestore';
import { beforeAll, describe, expect, it, vi } from 'vitest';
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

const EDITADO = 1_790_000_000_000;
const MOTIVO = 'Incluye un teléfono en la descripción.';
const rechazo = (code: string) => ({ code: `functions/${code}` });
const enUnDia = () => Date.now() + 86_400_000;

let eva: Awaited<ReturnType<typeof persona>>;
beforeAll(async () => {
  eva = await persona();
  await escribir(`admins/${eva.uid}`, {});
});

const actualizadoEn = Timestamp.fromMillis(EDITADO);
const preparar = (cambios: object = {}) => escenario({ actualizadoEn, ...cambios });
const trabajo = (id: string) => ({ tipo: 'trabajo', id });

describe('revisarPublicacion', () => {
  it.each([
    ['trabajo', 'jobs'],
    ['oficio', 'services'],
  ])('aprueba un %s, y repetirlo no falla', async (tipo, coleccion) => {
    const [id, ana] = [nuevoId(), nuevoId()];
    await escribir(`users/${ana}`, { nombre: 'Ana', verified: true });
    const autor = tipo === 'trabajo' ? { clientId: ana } : { workerId: ana };
    const anterior = { ...autor, status: 'PENDING_REVIEW', actualizadoEn, motivoRevision: MOTIVO };
    await escribir(`${coleccion}/${id}`, anterior);
    const datos = { tipo, id, decision: 'aprobar', version: EDITADO };
    await eva.revisar(datos);
    await eva.revisar(datos);
    expect(await leer(`${coleccion}/${id}`)).toMatchObject({
      status: 'OPEN',
      motivoRevision: null,
      actualizadoEn,
    });
  });

  it('nadie más decide, aunque sea su publicación', async () => {
    const { ana, id } = await preparar({ status: 'PENDING_REVIEW' });
    const visita = await persona(false);
    const datos = { ...trabajo(id), decision: 'aprobar', version: EDITADO };
    await expect(ana.revisar(datos)).rejects.toMatchObject(rechazo('permission-denied'));
    await expect(visita.revisar(datos)).rejects.toMatchObject(rechazo('unauthenticated'));
    await expect(
      ana.revisar({ ...trabajo(id), decision: 'darDeBaja', motivo: MOTIVO }),
    ).rejects.toMatchObject(rechazo('permission-denied'));
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'PENDING_REVIEW' });
  });

  it('no aprueba ni rechaza una versión distinta de la leída', async () => {
    const { id } = await preparar({ status: 'PENDING_REVIEW' });
    await cambiar(`jobs/${id}`, { actualizadoEn: Timestamp.fromMillis(EDITADO + 1) });
    for (const decision of [{ decision: 'aprobar' }, { decision: 'rechazar', motivo: MOTIVO }]) {
      await expect(
        eva.revisar({ ...trabajo(id), ...decision, version: EDITADO }),
      ).rejects.toThrow('cambió mientras la revisabas');
    }
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'PENDING_REVIEW' });
  });

  it('rechazar y dar de baja exigen un motivo', async () => {
    const { id } = await preparar({ status: 'PENDING_REVIEW' });
    for (const motivo of [undefined, '', 'Corto', 'a'.repeat(501)]) {
      for (const decision of ['rechazar', 'darDeBaja']) {
        await expect(
          eva.revisar({ ...trabajo(id), decision, version: EDITADO, motivo }),
        ).rejects.toMatchObject(rechazo('invalid-argument'));
      }
    }
    await eva.revisar({ ...trabajo(id), decision: 'rechazar', version: EDITADO, motivo: MOTIVO });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'REJECTED', motivoRevision: MOTIVO });
  });

  it.each(['DIRECT_OFFER', 'IN_PROGRESS', 'DISPUTED', 'COMPLETED', 'CANCELLED'])(
    'no toca un trabajo en %s',
    async (status) => {
      const { id } = await preparar({ status });
      for (const decision of ['aprobar', 'rechazar', 'darDeBaja']) {
        await expect(
          eva.revisar({ ...trabajo(id), decision, version: EDITADO, motivo: MOTIVO }),
        ).rejects.toMatchObject(rechazo('failed-precondition'));
      }
      expect(await leer(`jobs/${id}`)).toMatchObject({ status });
    },
  );
});

/** Beto postuló y tiene una oferta por responder. */
async function conOferta() {
  const todo = await preparar();
  const { ana, beto, id, chatDeBeto } = todo;
  await beto.postular({ trabajoId: id });
  const oferta = { trabajoId: id, workerId: beto.uid, monto: 45000, fecha: enUnDia() };
  await ana.enviarOferta(oferta);
  const ofertaId: string = (await leer(`chats/${chatDeBeto}`))?.oferta.id;
  return { ...todo, oferta, respuesta: { trabajoId: id, ofertaId, acepta: true } };
}

describe('un trabajo con postulantes', () => {
  it('editado, no admite ofertas ni postulaciones hasta que se aprueba', async () => {
    const { ana, beto, carla, id, chatDeBeto, oferta, respuesta } = await conOferta();
    await cambiar(`jobs/${id}`, { status: 'PENDING_REVIEW', titulo: 'Título sin revisar' });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        trabajoEstado: 'PENDING_REVIEW',
        titulo: 'Reparar enchufe',
      });
    }, espera);
    await expect(beto.responderOferta(respuesta)).rejects.toThrow('está en revisión');
    await expect(ana.enviarOferta({ ...oferta, monto: 50000 })).rejects.toThrow('está en revisión');
    await expect(carla.postular({ trabajoId: id })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );

    await eva.revisar({ ...trabajo(id), decision: 'aprobar', version: EDITADO });
    await beto.responderOferta(respuesta);
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'IN_PROGRESS', workerId: beto.uid });
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        trabajoEstado: 'IN_PROGRESS',
        titulo: 'Título sin revisar',
      });
    }, espera);
  });

  it('en revisión, el trabajador se puede retirar y su dueña cancelar', async () => {
    const { ana, beto, id, chatDeBeto } = await conOferta();
    await cambiar(`jobs/${id}`, { status: 'REJECTED' });
    await beto.retirar({ trabajoId: id });
    expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({ postulacion: 'WITHDRAWN' });
    await ana.cancelar({ trabajoId: id });
    expect(await leer(`jobs/${id}`)).toMatchObject({ status: 'CANCELLED' });
  });

  it('dado de baja, avisa una vez y ya no se puede aceptar ni cancelar', async () => {
    const { ana, beto, id, chatDeBeto, respuesta } = await conOferta();
    const datos = { ...trabajo(id), decision: 'darDeBaja', motivo: MOTIVO };
    await eva.revisar(datos);
    await eva.revisar(datos);
    await expect(beto.responderOferta(respuesta)).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    await expect(ana.cancelar({ trabajoId: id })).rejects.toMatchObject(
      rechazo('failed-precondition'),
    );
    await vi.waitFor(async () => {
      expect(await leer(`chats/${chatDeBeto}`)).toMatchObject({
        trabajoEstado: 'TAKEN_DOWN',
        ultimo: {
          autorId: 'administracion',
          texto: 'La administración dio de baja esta publicación.',
        },
        noLeidos: { [beto.uid]: 2 },
      });
    }, espera);
    expect(await avisosDe(chatDeBeto)).toHaveLength(3);
  });

  it('no se contrata directo desde un oficio que no está aprobado', async () => {
    const { ana, beto } = await preparar();
    const oficioId = nuevoId();
    await escribir(`services/${oficioId}`, {
      workerId: beto.uid,
      nombre: 'Beto',
      foto: null,
      categoria: 'Pintura',
      status: 'PENDING_REVIEW',
    });
    await expect(
      ana.contratarDirecto({
        trabajoId: nuevoId(),
        oficioId,
        titulo: 'Pintar una pieza',
        descripcion: 'Una pieza de doce metros.',
        comuna: 'Macul',
        fotos: [],
        monto: 45000,
        fecha: enUnDia(),
      }),
    ).rejects.toThrow('ya no está publicado');
  });
});
