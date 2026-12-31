import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chat, ServicioChats } from '../chats/tipos.ts';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { CHAT } from '../pruebas/chatsFicticios.ts';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { OFICIO, pagina, TRABAJO } from '../pruebas/publicacionesFicticias.ts';
import { paraCampoFecha } from '../publicaciones/formato.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';
import type { Oferta, ServicioOfertas } from './tipos.ts';

const manana = new Date(Date.now() + 86_400_000);
manana.setSeconds(0, 0);
const OFERTA: Oferta = { id: 'oferta-1', monto: 45000, fecha: manana, estado: 'SENT' };

/** Ana contrata en CHAT; aquí es quien trabaja. */
const COMO_TRABAJADORA: Chat = {
  ...CHAT,
  clientId: 'carla',
  clientNombre: 'Carla Ficticia',
  workerId: 'ana',
  workerNombre: 'Ana Ficticia',
};

function abrirChat(
  chat: Chat,
  ofertas: Partial<ServicioOfertas> = {},
  publicaciones: Partial<ServicioPublicaciones> = { leerTrabajo: async () => TRABAJO },
) {
  const chats: Partial<ServicioChats> = {
    escucharChat(_id, { alRecibir }) {
      alRecibir(chat);
      return () => {};
    },
  };
  const cuentas = crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA });
  abrirApp('/chats/x', cuentas, publicaciones, chats, ofertas);
}
const clic = (name: string | RegExp, rol = 'button') =>
  userEvent.click(screen.getByRole(rol, { name }));
const boton = (name: string | RegExp) => screen.queryByRole('button', { name });
const escribirFecha = async (etiqueta: string, fecha: Date) => {
  const campo = screen.getByLabelText(etiqueta);
  await userEvent.clear(campo);
  await userEvent.type(campo, paraCampoFecha(fecha));
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('enviar una oferta', () => {
  it('exige fecha acordada y un monto válido', async () => {
    const enviar = vi.fn().mockResolvedValue(undefined);
    abrirChat(CHAT, { enviar });
    await titulo('Beto Ficticio');
    await clic('Enviar oferta');
    const monto = await screen.findByLabelText('Monto en pesos');
    expect(monto).toHaveValue('30000');
    await clic('Confirmar y enviar');
    expect(screen.getByText('Elige la fecha y hora acordada.')).toBeVisible();
    expect(enviar).not.toHaveBeenCalled();

    await userEvent.clear(monto);
    await userEvent.type(monto, '-45000');
    await escribirFecha('Fecha y hora acordada', manana);
    await clic('Confirmar y enviar');
    expect(enviar).not.toHaveBeenCalled();

    await userEvent.clear(monto);
    await userEvent.type(monto, '45.000');
    await clic('Confirmar y enviar');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(enviar).toHaveBeenCalledExactlyOnceWith(CHAT.jobId, 'beto', { monto: 45000, fecha: manana });
  });

  it('si falla, muestra el motivo y conserva lo escrito', async () => {
    const motivo = 'Este trabajo ya no recibe ofertas.';
    const enviar = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error(motivo), { code: 'functions/failed-precondition' }));
    abrirChat(CHAT, { enviar }, { leerTrabajo: async () => ({ ...TRABAJO, fecha: manana }) });
    await titulo('Beto Ficticio');
    await clic('Enviar oferta');
    await screen.findByLabelText('Monto en pesos');
    await clic('Confirmar y enviar');
    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(screen.getByLabelText('Fecha y hora acordada')).toHaveValue(paraCampoFecha(manana));
  });
});

describe('cada rol ve solo sus acciones', () => {
  it('quien envió la oferta no la puede aceptar', async () => {
    abrirChat({ ...CHAT, oferta: OFERTA });
    expect(await screen.findByText(/Falta que Beto Ficticio responda/)).toBeVisible();
    expect(screen.getByText('$45.000')).toBeVisible();
    expect(boton('Cambiar oferta')).toBeVisible();
    expect(boton('Aceptar')).toBeNull();
    expect(boton('Rechazar')).toBeNull();
  });

  it('el trabajador no envía ofertas', async () => {
    abrirChat(COMO_TRABAJADORA);
    await titulo('Carla Ficticia');
    expect(boton(/oferta/)).toBeNull();
  });

  it.each([
    ['Aceptar', 'Sí, aceptar', true],
    ['Rechazar', 'Sí, rechazar', false],
  ])('el trabajador puede %s después de confirmar', async (accion, confirmar, acepta) => {
    const responder = vi.fn().mockResolvedValue(undefined);
    abrirChat({ ...COMO_TRABAJADORA, oferta: OFERTA }, { responder });
    await titulo('Carla Ficticia');
    expect(boton(/Cambiar|Enviar o/)).toBeNull();
    await clic(accion);
    expect(responder).not.toHaveBeenCalled();
    await clic(confirmar);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(responder).toHaveBeenCalledExactlyOnceWith(CHAT.jobId, 'oferta-1', acepta);
  });
});

describe('avance', () => {
  const ACEPTADO: Chat = {
    ...CHAT,
    oferta: { ...OFERTA, estado: 'ACCEPTED' },
    postulacion: 'ACCEPTED',
    trabajoEstado: 'IN_PROGRESS',
  };

  it('en curso, marca como realizado', async () => {
    const marcarRealizado = vi.fn().mockResolvedValue(undefined);
    abrirChat(ACEPTADO, { marcarRealizado });
    expect(await screen.findByText('Trabajo en curso')).toBeVisible();
    expect(screen.getByLabelText('Mensaje')).toBeVisible();
    await clic('Marcar como realizado');
    await clic('Sí, está realizado');
    await waitFor(() => expect(marcarRealizado).toHaveBeenCalledExactlyOnceWith(CHAT.jobId));
  });

  it.each<[string, Partial<Chat>, RegExp, boolean]>([
    ['ya marqué', { realizadoPor: ['ana'] }, /Falta que Beto Ficticio lo confirme/, false],
    ['la otra persona marcó', { realizadoPor: ['beto'] }, /Beto Ficticio marcó/, true],
    [
      'ambos marcaron',
      { realizadoPor: ['ana', 'beto'], trabajoEstado: 'COMPLETED' },
      /^Trabajo realizado$/,
      false,
    ],
  ])('cuando %s', async (_caso, cambio, texto, puedeMarcar) => {
    abrirChat({ ...ACEPTADO, ...cambio });
    expect(await screen.findByText(texto)).toBeVisible();
    expect(boton('Marcar como realizado') !== null).toBe(puedeMarcar);
  });

  it('si eligieron a otra persona, el chat se cierra', async () => {
    abrirChat({ ...COMO_TRABAJADORA, oferta: OFERTA, postulacion: 'NOT_SELECTED' });
    expect(await screen.findByText(/Trabajo asignado a otra persona/)).toBeVisible();
    expect(boton('Aceptar')).toBeNull();
    expect(screen.queryByLabelText('Mensaje')).not.toBeInTheDocument();
  });
});

describe('contratar directo', () => {
  const DE_BETO = { ...OFICIO, id: 'oficio-de-beto', workerId: 'beto', nombre: 'Beto Ficticio' };

  it('se ofrece solo en oficios ajenos y abre el chat al guardar', async () => {
    const contratarDirecto = vi.fn().mockResolvedValue('nuevo_beto');
    abrirApp('/contratar/buscar', crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }), {
      buscarOficios: async () => pagina({ ...OFICIO, titulo: 'Oficio propio' }, DE_BETO),
      leerOficio: async () => DE_BETO,
      contratarDirecto,
    });
    const propio = await screen.findByRole('article', { name: 'Oficio propio' });
    expect(within(propio).queryByRole('link', { name: /Contratar/ })).not.toBeInTheDocument();
    await clic(/Contratar a Beto Ficticio/, 'link');
    expect(await titulo('Contratar a Beto Ficticio')).toBeVisible();

    await userEvent.type(await screen.findByLabelText('Título'), 'Cambiar la llave');
    await userEvent.type(screen.getByLabelText('Descripción'), 'Gotea desde ayer en el baño.');
    await userEvent.type(screen.getByLabelText('Monto en pesos'), '25000');
    await clic('Enviar oferta');
    expect(screen.getByText('Elige la fecha y hora acordada.')).toBeVisible();
    await escribirFecha('Fecha y hora acordada', manana);
    await clic('Enviar oferta');
    expect(await screen.findByLabelText('Mensaje')).toBeVisible();
    expect(contratarDirecto).toHaveBeenCalledExactlyOnceWith(
      'ana',
      'id-nuevo',
      'oficio-de-beto',
      expect.objectContaining({ monto: 25000, fecha: manana, comuna: 'Macul' }),
      [],
    );
  });

  it('en Mis trabajos se puede abrir su chat y cancelar, pero no editar', async () => {
    const directo = { ...TRABAJO, status: 'DIRECT_OFFER' as const, workerId: 'beto' };
    abrirApp('/contratar/trabajos', crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }), {
      misTrabajos: async () => pagina(directo),
    });
    expect(await screen.findByText('Contratación directa')).toBeVisible();
    expect(screen.getByRole('link', { name: /Abrir chat/ })).toHaveAttribute(
      'href',
      '/chats/trabajo-de-ana_beto',
    );
    expect(boton(/Cancelar/)).toBeVisible();
    expect(screen.queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
  });
});
