import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { CHAT, MENSAJE } from '../pruebas/chatsFicticios.ts';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { pagina, TRABAJO } from '../pruebas/publicacionesFicticias.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';
import type { Chat, Oyente, ServicioChats } from './tipos.ts';

const conAna = (
  ruta: string,
  chats: Partial<ServicioChats> = {},
  publicaciones: Partial<ServicioPublicaciones> = {},
) =>
  abrirApp(
    ruta,
    crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }),
    publicaciones,
    chats,
  );
const con = (...lista: Chat[]): Partial<ServicioChats> => ({
  escucharMisChats(_uid, _limite, { alRecibir }) {
    alRecibir(lista);
    return () => {};
  },
});
const unChat = (chat: Chat): Partial<ServicioChats> => ({
  escucharChat(_id, { alRecibir }) {
    alRecibir(chat);
    return () => {};
  },
});
const clic = (name: string | RegExp, rol = 'button') =>
  userEvent.click(screen.getByRole(rol, { name }));
const falla = (code: string, texto = code) => Object.assign(new Error(texto), { code });

/** Ana como trabajadora en el trabajo de Carla. */
const COMO_TRABAJADORA: Chat = {
  ...CHAT,
  id: 'ajeno_ana',
  jobId: 'ajeno',
  clientId: 'carla',
  clientNombre: 'Carla Ficticia',
  workerId: 'ana',
  workerNombre: 'Ana Ficticia',
  titulo: 'Podar un árbol',
  noLeidos: { carla: 0, ana: 0 },
};
const AJENO = { ...TRABAJO, id: 'ajeno', clientId: 'carla', titulo: 'Podar un árbol' };
const ofertas = { buscarTrabajos: async () => pagina(TRABAJO, AJENO) };

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('postular', () => {
  it('postula, abre el chat y no se ofrece en el trabajo propio', async () => {
    const postular = vi.fn().mockResolvedValue('ajeno_ana');
    conAna('/trabajar/ofertas', { postular, ...unChat(COMO_TRABAJADORA) }, ofertas);
    const propio = await screen.findByRole('article', { name: 'Reparar enchufe' });
    expect(within(propio).queryByRole('button', { name: /ostular/ })).not.toBeInTheDocument();
    await clic('Postular y chatear: Podar un árbol');
    expect(await titulo('Carla Ficticia')).toBeVisible();
    expect(postular).toHaveBeenCalledExactlyOnceWith('ajeno');
  });

  it('si el servidor lo rechaza, muestra el motivo y no abre un chat', async () => {
    const motivo = 'Este trabajo ya no recibe postulaciones.';
    const postular = vi.fn().mockRejectedValue(falla('functions/failed-precondition', motivo));
    conAna('/trabajar/ofertas', { postular }, ofertas);
    await screen.findByText('Podar un árbol');
    await clic(/Postular y chatear/);
    expect(await screen.findByRole('alert')).toHaveTextContent(motivo);
    expect(await titulo('Ofertas')).toBeVisible();
  });

  it('si ya postuló, abre el chat que existe', async () => {
    conAna('/trabajar/ofertas', con(COMO_TRABAJADORA), ofertas);
    expect(await screen.findByRole('link', { name: /Postulado · Abrir chat/ })).toHaveAttribute(
      'href',
      '/chats/ajeno_ana',
    );
  });

  it('un invitado debe iniciar sesión', async () => {
    abrirApp('/trabajar/ofertas', crearCuentasFicticias(), { buscarTrabajos: async () => pagina(AJENO) });
    await screen.findByText('Podar un árbol');
    await clic('Inicia sesión para postular', 'link');
    expect(await titulo('Iniciar sesión')).toBeVisible();
  });

  it('retira la postulación después de confirmar', async () => {
    const retirarPostulacion = vi.fn().mockResolvedValue(undefined);
    conAna('/trabajar/trabajos', { ...con(COMO_TRABAJADORA, CHAT), retirarPostulacion });
    await screen.findByRole('article', { name: 'Podar un árbol' });
    expect(screen.queryByRole('article', { name: 'Reparar enchufe' })).not.toBeInTheDocument();
    await clic('Retirar postulación a Podar un árbol');
    expect(retirarPostulacion).not.toHaveBeenCalled();
    await clic('Sí, retirar');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(retirarPostulacion).toHaveBeenCalledWith('ajeno');
  });
});

describe('lista de chats', () => {
  it('cada modo muestra los chats de ese rol y cuenta los no leídos', async () => {
    conAna(
      '/contratar/chats',
      con({ ...CHAT, noLeidos: { ana: 3, beto: 0 } }, { ...COMO_TRABAJADORA, noLeidos: { ana: 1 } }),
    );
    expect(await screen.findByRole('link', { name: /Beto Ficticio.*3 sin leer/ })).toBeVisible();
    expect(screen.queryByText('Carla Ficticia')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /1 sin leer.*Chats/ })).toBeVisible();
  });

  it('el empleador puede agruparlos por trabajo', async () => {
    const otro = { ...CHAT, id: 'otro', workerId: 'dani', workerNombre: 'Dani Ficticio' };
    conAna('/contratar/chats', con(CHAT, otro));
    await screen.findByText('Beto Ficticio');
    await clic('Por trabajo');
    expect(await screen.findByRole('heading', { name: 'Reparar enchufe (2)' })).toBeVisible();
  });

  it('un error no se confunde con no tener chats', async () => {
    conAna('/trabajar/chats', {
      escucharMisChats(_uid, _limite, { alFallar }) {
        alFallar(falla('unavailable'));
        return () => {};
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    expect(screen.queryByText('Sin chats todavía')).not.toBeInTheDocument();
  });
});

describe('conversación', () => {
  it('quien publicó no ve acciones del trabajador, y viceversa', async () => {
    conAna('/chats/x', unChat(CHAT));
    expect(await titulo('Beto Ficticio')).toBeVisible();
    expect(screen.getByText(/Trabajador · Reparar enchufe/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /Retirar/ })).not.toBeInTheDocument();
  });

  it('borra lo escrito solo si se guardó, y reintenta con el mismo ID', async () => {
    const enviar = vi
      .fn()
      .mockRejectedValueOnce(falla('unavailable'))
      .mockResolvedValue(undefined);
    let numero = 0;
    conAna('/chats/x', { enviar, nuevoId: () => `id-${++numero}` });
    const campo = await screen.findByLabelText('Mensaje');
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    await userEvent.type(campo, '  Hola{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    expect(campo).toHaveValue('  Hola');
    await clic('Enviar');
    await waitFor(() => expect(campo).toHaveValue(''));
    expect(enviar.mock.calls.map(([, uid, mensaje]) => [uid, mensaje])).toEqual([
      ['ana', { id: 'id-1', texto: 'Hola', foto: null }],
      ['ana', { id: 'id-1', texto: 'Hola', foto: null }],
    ]);
    await userEvent.type(campo, 'Otro{Enter}');
    await waitFor(() => expect(enviar).toHaveBeenCalledTimes(3));
    expect(enviar.mock.lastCall?.[2].id).toBe('id-2');
  });

  it('se marca como leído al abrirlo y cuando llega otro mensaje', async () => {
    const marcarLeido = vi.fn().mockResolvedValue(undefined);
    let oyente: Oyente<Chat> | undefined;
    conAna('/chats/x', {
      marcarLeido,
      escucharChat(_id, nuevo) {
        oyente = nuevo;
        nuevo.alRecibir(CHAT);
        return () => {};
      },
    });
    expect(await screen.findByText(MENSAJE.texto)).toBeVisible();
    expect(marcarLeido).not.toHaveBeenCalled();
    act(() => oyente?.alRecibir({ ...CHAT, noLeidos: { ana: 1, beto: 0 } }));
    expect(marcarLeido).toHaveBeenCalledExactlyOnceWith(CHAT.id, 'ana');
  });

  it.each([
    ['Postulación retirada', { postulacion: 'WITHDRAWN' as const }],
    ['Trabajo cancelado', { trabajoEstado: 'CANCELLED' }],
  ])('con "%s" se lee pero no se escribe', async (motivo, cambio) => {
    conAna('/chats/x', unChat({ ...CHAT, ...cambio }));
    expect(await screen.findByText(new RegExp(motivo))).toBeVisible();
    expect(await screen.findByText(MENSAJE.texto)).toBeVisible();
    expect(screen.queryByLabelText('Mensaje')).not.toBeInTheDocument();
  });

  it('un chat ajeno no se abre', async () => {
    conAna('/chats/x', {
      escucharChat(_id, { alFallar }) {
        alFallar(falla('permission-denied'));
        return () => {};
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos este chat');
  });

  it('muestra la publicación en una ventana', async () => {
    conAna('/chats/x', {}, { leerTrabajo: async () => TRABAJO });
    await titulo('Beto Ficticio');
    await clic(/Ver publicación/);
    expect(await within(screen.getByRole('dialog')).findByText('$30.000')).toBeVisible();
  });
});

it('el empleador llega a sus postulantes desde el trabajo', async () => {
  conAna('/contratar/trabajos', con(CHAT), { misTrabajos: async () => pagina(TRABAJO) });
  expect(await screen.findByRole('link', { name: /Ver postulantes/ })).toHaveTextContent('(1)');
});
