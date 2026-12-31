import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chat } from '../chats/tipos.ts';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { CHAT } from '../pruebas/chatsFicticios.ts';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { OFICIO, pagina, TRABAJO } from '../pruebas/publicacionesFicticias.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';

const PENDIENTE = { ...TRABAJO, status: 'PENDING_REVIEW' as const };
const MOTIVO = 'Incluye un teléfono.';

const abrir = (
  ruta: string,
  publicaciones: Partial<ServicioPublicaciones> = {},
  { administra = true, chat = CHAT }: { administra?: boolean; chat?: Chat } = {},
) =>
  abrirApp(
    ruta,
    crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }),
    publicaciones,
    {
      escucharChat(_id, { alRecibir }) {
        alRecibir(chat);
        return () => {};
      },
    },
    {},
    { reclamos: { esAdministracion: async () => administra } },
  );
const clic = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const boton = (name: string | RegExp) => screen.queryByRole('button', { name });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('panel de publicaciones', () => {
  it('no existe para quien no administra', async () => {
    const trabajosPorEstado = vi.fn();
    abrir('/administracion/publicaciones', { trabajosPorEstado }, { administra: false });
    expect(await titulo('No encontramos esta página')).toBeVisible();
    expect(trabajosPorEstado).not.toHaveBeenCalled();
  });

  it('aprueba la versión que se leyó y la saca de la lista', async () => {
    const revisar = vi.fn().mockResolvedValue(undefined);
    const trabajosPorEstado = vi
      .fn()
      .mockResolvedValueOnce(pagina(PENDIENTE))
      .mockResolvedValue(pagina());
    abrir('/administracion/publicaciones', { trabajosPorEstado, revisar });
    await screen.findByText('Reparar enchufe');
    expect(trabajosPorEstado).toHaveBeenCalledWith('PENDING_REVIEW');
    await clic('Aprobar Reparar enchufe');
    expect(await screen.findByText('No hay nada por revisar')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('ya está publicada');
    expect(revisar).toHaveBeenCalledExactlyOnceWith('trabajo', TRABAJO.id, {
      decision: 'aprobar',
      leida: TRABAJO.actualizadoEn,
    });
  });

  it('si falla lo dice, no muestra éxito y vuelve a cargar', async () => {
    const error = Object.assign(new Error('La publicación cambió mientras la revisabas.'), {
      code: 'functions/failed-precondition',
    });
    const trabajosPorEstado = vi
      .fn()
      .mockResolvedValueOnce(pagina(PENDIENTE))
      .mockResolvedValue(pagina({ ...PENDIENTE, titulo: 'Versión nueva' }));
    abrir('/administracion/publicaciones', {
      trabajosPorEstado,
      revisar: vi.fn().mockRejectedValue(error),
    });
    await screen.findByText('Reparar enchufe');
    await clic('Aprobar Reparar enchufe');
    expect(await screen.findByText('Versión nueva')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('cambió mientras la revisabas');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('rechazar un oficio exige un motivo', async () => {
    const revisar = vi.fn().mockResolvedValue(undefined);
    abrir('/administracion/publicaciones?tipo=oficio', {
      oficiosPorEstado: async () => pagina({ ...OFICIO, status: 'PENDING_REVIEW' }),
      revisar,
    });
    await screen.findByText('Gasfitería a domicilio');
    await clic('Rechazar Gasfitería a domicilio');
    await clic('Sí, rechazar');
    expect(screen.getByLabelText('Motivo')).toBeInvalid();
    expect(revisar).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Motivo'), MOTIVO);
    await clic('Sí, rechazar');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(revisar).toHaveBeenCalledExactlyOnceWith('oficio', OFICIO.id, {
      decision: 'rechazar',
      leida: OFICIO.actualizadoEn,
      motivo: MOTIVO,
    });
  });

  it('lo publicado se puede dar de baja; lo dado de baja ya no se toca', async () => {
    const revisar = vi.fn().mockResolvedValue(undefined);
    const trabajosPorEstado = vi.fn<ServicioPublicaciones['trabajosPorEstado']>(async (status) =>
      pagina({ ...TRABAJO, status }),
    );
    abrir('/administracion/publicaciones', { trabajosPorEstado, revisar });
    await screen.findByText('Reparar enchufe');
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Publicadas');
    await userEvent.click(await screen.findByRole('button', { name: 'Dar de baja Reparar enchufe' }));
    expect(boton(/Aprobar/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Motivo'), MOTIVO);
    await clic('Sí, dar de baja');
    expect(await screen.findByRole('status')).toHaveTextContent('Dada de baja.');
    expect(revisar).toHaveBeenCalledWith('trabajo', TRABAJO.id, {
      decision: 'darDeBaja',
      motivo: MOTIVO,
    });
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Dadas de baja');
    await waitFor(() => expect(trabajosPorEstado).toHaveBeenLastCalledWith('TAKEN_DOWN'));
    await screen.findByText('Reparar enchufe');
    expect(boton(/Dar de baja/)).not.toBeInTheDocument();
  });
});

describe('quien publica', () => {
  it('ve el estado y el motivo; lo rechazado se corrige y lo dado de baja no', async () => {
    abrir('/contratar/trabajos', {
      misTrabajos: async () =>
        pagina(
          { ...PENDIENTE, id: 'uno', titulo: 'Trabajo uno' },
          { ...TRABAJO, id: 'dos', titulo: 'Trabajo dos', status: 'REJECTED', motivoRevision: MOTIVO },
          { ...TRABAJO, id: 'tres', titulo: 'Trabajo tres', status: 'TAKEN_DOWN', motivoRevision: MOTIVO },
        ),
    });
    const tarjeta = async (name: string) => within(await screen.findByRole('article', { name }));
    expect((await tarjeta('Trabajo uno')).getByText('En revisión')).toBeVisible();
    const rechazado = await tarjeta('Trabajo dos');
    expect(rechazado.getByText(MOTIVO)).toBeVisible();
    expect(rechazado.getByRole('link', { name: /Editar/ })).toBeVisible();
    const deBaja = await tarjeta('Trabajo tres');
    expect(deBaja.getByText('Dado de baja')).toBeVisible();
    expect(deBaja.getByText(MOTIVO)).toBeVisible();
    expect(deBaja.queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
    expect(deBaja.queryByRole('button', { name: /Cancelar/ })).not.toBeInTheDocument();
  });

  it('en revisión, el chat sigue abierto pero sin ofertas', async () => {
    abrir('/chats/x', {}, { chat: { ...CHAT, trabajoEstado: 'PENDING_REVIEW' } });
    await titulo('Beto Ficticio');
    expect(screen.getByText('Publicación en revisión')).toBeVisible();
    expect(boton('Enviar oferta')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Mensaje')).toBeVisible();
  });

  it('dada de baja, el chat se cierra', async () => {
    abrir('/chats/x', {}, { chat: { ...CHAT, trabajoEstado: 'TAKEN_DOWN' } });
    await titulo('Beto Ficticio');
    expect(screen.getByText(/Publicación dada de baja\. Ya no se puede escribir/)).toBeVisible();
    expect(screen.queryByLabelText('Mensaje')).not.toBeInTheDocument();
  });
});
