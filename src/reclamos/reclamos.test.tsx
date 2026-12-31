import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Calificacion, ServicioCalificaciones } from '../calificaciones/tipos.ts';
import type { Chat } from '../chats/tipos.ts';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { CHAT } from '../pruebas/chatsFicticios.ts';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { pagina } from '../pruebas/publicacionesFicticias.ts';
import type { Reclamo, ServicioReclamos } from './tipos.ts';

const fecha = new Date('2027-01-15T13:00:00Z');
const EN_CURSO: Chat = {
  ...CHAT,
  oferta: { id: 'oferta-1', monto: 45000, fecha, estado: 'ACCEPTED' },
  postulacion: 'ACCEPTED',
  trabajoEstado: 'IN_PROGRESS',
};
const RECLAMO: Reclamo = {
  id: CHAT.jobId,
  chatId: CHAT.id,
  clientId: 'carla',
  clientNombre: 'Carla Ficticia',
  workerId: 'beto',
  workerNombre: 'Beto Ficticio',
  titulo: 'Reparar enchufe',
  acuerdo: { monto: 45000, fecha },
  realizadoPor: ['beto'],
  canceladoPor: null,
  abiertoPor: 'carla',
  motivo: 'No llegó',
  detalle: 'Esperé dos horas.',
  estado: 'OPEN',
  resolucion: null,
  creadoEn: fecha,
};

interface Etapa5 {
  calificaciones?: Partial<ServicioCalificaciones>;
  reclamos?: Partial<ServicioReclamos>;
}
const abrir = (ruta: string, servicios: Etapa5 = {}, chat: Chat = CHAT) =>
  abrirApp(
    ruta,
    crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }),
    {},
    {
      escucharChat(_id, { alRecibir }) {
        alRecibir(chat);
        return () => {};
      },
    },
    {},
    servicios,
  );
const clic = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const boton = (name: string | RegExp) => screen.queryByRole('button', { name });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('calificar', () => {
  const REALIZADO: Chat = { ...EN_CURSO, trabajoEstado: 'COMPLETED', realizadoPor: ['ana', 'beto'] };

  it('exige estrellas; el comentario es opcional', async () => {
    const calificar = vi.fn().mockResolvedValue(undefined);
    abrir('/chats/x', { calificaciones: { calificar } }, REALIZADO);
    await titulo('Beto Ficticio');
    await clic('Calificar a Beto Ficticio');
    await clic('Enviar calificación');
    expect(screen.getByText('Toca las estrellas para poner tu nota.')).toBeVisible();
    expect(calificar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('radio', { name: '4 estrellas' }));
    await clic('Enviar calificación');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calificar).toHaveBeenCalledExactlyOnceWith(CHAT.jobId, { nota: 4, comentario: '' });
  });

  it('si falla, lo dice y conserva lo escrito', async () => {
    const calificar = vi.fn().mockRejectedValue({ code: 'functions/unavailable' });
    abrir('/chats/x', { calificaciones: { calificar } }, REALIZADO);
    await titulo('Beto Ficticio');
    await clic('Calificar a Beto Ficticio');
    await userEvent.click(screen.getByRole('radio', { name: '5 estrellas' }));
    await userEvent.type(screen.getByLabelText(/Comentario/), 'Muy puntual');
    await clic('Enviar calificación');
    expect(await screen.findByRole('alert')).toHaveTextContent('El servidor no respondió.');
    expect(screen.getByLabelText(/Comentario/)).toHaveValue('Muy puntual');
    expect(screen.getByRole('radio', { name: '5 estrellas' })).toBeChecked();
  });

  it('no se ofrece dos veces ni antes de terminar', async () => {
    abrir('/chats/x', {}, { ...REALIZADO, calificadoPor: ['ana'] });
    expect(await screen.findByText('Ya calificaste a Beto Ficticio.')).toBeVisible();
    expect(boton(/Calificar/)).toBeNull();
  });
});

describe('perfil de una persona', () => {
  const persona = {
    uid: 'beto',
    verificada: true,
    nombre: 'Beto Ficticio',
    comuna: 'Macul',
    foto: null,
    calificaciones: { trabajador: { promedio: 4.5, cantidad: 2 }, empleador: null },
  };
  const nota: Calificacion = {
    id: 'n1',
    autorId: 'ana',
    autorNombre: 'Ana Ficticia',
    paraRol: 'trabajador',
    categoria: 'Electricidad',
    nota: 4,
    comentario: 'Muy puntual',
    creadoEn: fecha,
  };

  it('muestra el promedio de cada rol y los comentarios', async () => {
    abrir('/personas/beto', {
      calificaciones: { leerPersona: async () => persona, recibidas: async () => pagina(nota) },
    });
    expect(await titulo('Beto Ficticio')).toBeVisible();
    expect(screen.getByText('4,5')).toBeVisible();
    expect(screen.getByText('2 calificaciones')).toBeVisible();
    expect(screen.getByText('Sin calificaciones')).toBeVisible();
    expect(await screen.findByText('Muy puntual')).toBeVisible();
    expect(screen.getByRole('img', { name: '4 de 5 estrellas' })).toBeVisible();
  });

  it('si no existe, lo dice', async () => {
    abrir('/personas/nadie');
    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos a esta persona.');
  });
});

describe('problemas con un trabajo aceptado', () => {
  it('se cancela con un motivo', async () => {
    const cancelarEnCurso = vi.fn().mockResolvedValue(undefined);
    abrir('/chats/x', { reclamos: { cancelarEnCurso } }, EN_CURSO);
    await titulo('Beto Ficticio');
    await clic('Tengo un problema');
    await clic('Cancelar el trabajo');
    await clic('Sí, cancelar trabajo');
    expect(screen.getByText('Escribe al menos 10 caracteres.')).toBeVisible();
    expect(cancelarEnCurso).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('¿Por qué lo cancelas?'), 'No llegó a la hora.');
    await clic('Sí, cancelar trabajo');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(cancelarEnCurso).toHaveBeenCalledExactlyOnceWith(CHAT.jobId, 'No llegó a la hora.');
  });

  it('si alguien ya lo marcó realizado, solo queda reclamar', async () => {
    const abrirReclamo = vi.fn().mockResolvedValue(undefined);
    abrir('/chats/x', { reclamos: { abrir: abrirReclamo } }, { ...EN_CURSO, realizadoPor: ['beto'] });
    await titulo('Beto Ficticio');
    await clic('Tengo un problema');
    expect(boton('Cancelar el trabajo')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Motivo'), 'No llegó');
    await userEvent.type(screen.getByLabelText('¿Qué pasó?'), 'Esperé dos horas.');
    await clic('Abrir reclamo');
    await waitFor(() =>
      expect(abrirReclamo).toHaveBeenCalledExactlyOnceWith(CHAT.jobId, {
        motivo: 'No llegó',
        detalle: 'Esperé dos horas.',
      }),
    );
  });

  it('con un reclamo abierto no se marca ni se cancela, pero se puede escribir', async () => {
    abrir('/chats/x', {}, { ...EN_CURSO, trabajoEstado: 'DISPUTED', conReclamo: true });
    expect(await screen.findByText('Reclamo en revisión')).toBeVisible();
    expect(boton(/realizado|problema/)).toBeNull();
    expect(screen.getByLabelText('Mensaje')).toBeVisible();
  });

  it.each([
    ['canceló la otra persona', { canceladoPor: 'beto' }, true],
    ['cancelé yo', { canceladoPor: 'ana' }, false],
    ['ya hubo reclamo', { canceladoPor: 'beto', conReclamo: true }, false],
  ])('trabajo cancelado: %s', async (_caso, cambio, puede) => {
    abrir('/chats/x', {}, { ...EN_CURSO, trabajoEstado: 'CANCELLED', ...cambio });
    expect(await screen.findByText(/Ya no se puede escribir/)).toBeVisible();
    expect(boton(/abrir reclamo/) !== null).toBe(puede);
  });
});

describe('calificar después de un reclamo', () => {
  it.each([
    ['cancelado y me toca', 'CANCELLED', ['ana'], true],
    ['cancelado y no me toca', 'CANCELLED', ['beto'], false],
    ['realizado y no me toca', 'COMPLETED', [], false],
  ])('%s', async (_caso, trabajoEstado, puedenCalificar, puede) => {
    abrir('/chats/x', {}, { ...EN_CURSO, trabajoEstado, puedenCalificar, conReclamo: true });
    await titulo('Beto Ficticio');
    expect(boton('Calificar a Beto Ficticio') !== null).toBe(puede);
    expect(screen.queryByText(/decidió que no calificas/) !== null).toBe(!puede);
  });
});

describe('panel de administración', () => {
  const esAdministracion = async () => true;

  it('no aparece ni se abre sin permiso', async () => {
    const listar = vi.fn();
    abrir('/administracion/reclamos', { reclamos: { listar } });
    expect(await titulo('No encontramos esta página')).toBeVisible();
    expect(listar).not.toHaveBeenCalled();
  });

  it('con permiso, aparece en Mi cuenta y lista los reclamos', async () => {
    abrir('/perfil', { reclamos: { esAdministracion, listar: async () => pagina(RECLAMO) } });
    await userEvent.click(await screen.findByRole('link', { name: 'Administración: reclamos' }));
    expect(await screen.findByRole('article', { name: 'Reparar enchufe' })).toHaveTextContent(
      'No llegó',
    );
  });

  it('resuelve con un resultado y una explicación, sin marcar el chat como leído', async () => {
    const resolver = vi.fn().mockResolvedValue(undefined);
    const reclamos = { esAdministracion, leer: async () => RECLAMO, resolver };
    abrir(`/administracion/reclamos/${RECLAMO.id}`, { reclamos }, {
      ...EN_CURSO,
      clientId: 'carla',
      clientNombre: 'Carla Ficticia',
      trabajoEstado: 'DISPUTED',
    });
    expect(await titulo('Reparar enchufe')).toBeVisible();
    expect(screen.getByText('Carla Ficticia reclama: No llegó')).toBeVisible();
    expect(await screen.findByText('Beto Ficticio:')).toBeVisible();
    await clic('Resolver reclamo');
    expect(screen.getByText('Elige cómo queda el trabajo.')).toBeVisible();
    expect(resolver).not.toHaveBeenCalled();
    expect(screen.getByText('Elige quién puede calificar.')).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: /Cancelado/ }));
    await userEvent.click(screen.getByRole('radio', { name: 'Solo Carla Ficticia (empleador)' }));
    await userEvent.type(screen.getByLabelText('Explicación'), 'El chat lo confirma.');
    await clic('Resolver reclamo');
    expect(await screen.findByText('Quedó cancelado')).toBeVisible();
    expect(resolver).toHaveBeenCalledExactlyOnceWith(RECLAMO.id, {
      resultado: 'CANCELLED',
      califican: 'empleador',
      explicacion: 'El chat lo confirma.',
    });
  });

  it('quien participa en el trabajo no lo puede resolver', async () => {
    const leer = async () => ({ ...RECLAMO, clientId: 'ana' });
    abrir(`/administracion/reclamos/${RECLAMO.id}`, { reclamos: { esAdministracion, leer } });
    expect(await screen.findByText(/Participas en este trabajo/)).toBeVisible();
    expect(boton('Resolver reclamo')).toBeNull();
  });
});
