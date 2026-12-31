import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { OFICIO, pagina, TRABAJO } from '../pruebas/publicacionesFicticias.ts';
import type { ServicioPublicaciones } from './tipos.ts';

const conAna = (ruta: string, cambios: Partial<ServicioPublicaciones>) =>
  abrirApp(ruta, crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }), cambios);
const clic = (name: string | RegExp, rol = 'button') =>
  userEvent.click(screen.getByRole(rol, { name }));
const falla = (code: string) => Object.assign(new Error(code), { code });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('ofertas', () => {
  it('un invitado las ve, sin las que ya pasaron de fecha', async () => {
    const vencido = { ...TRABAJO, id: 'otro', titulo: 'Trabajo vencido', fecha: new Date(0) };
    abrirApp('/trabajar/ofertas', crearCuentasFicticias(), {
      buscarTrabajos: async () => pagina(TRABAJO, vencido),
    });
    expect(await screen.findByRole('heading', { name: 'Reparar enchufe' })).toBeVisible();
    expect(screen.getByText('$30.000')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ana Ficticia' })).toHaveAttribute(
      'href',
      '/personas/ana',
    );
    expect(screen.queryByText('Trabajo vencido')).not.toBeInTheDocument();
  });

  it('filtra por oficio y comuna, y descarta la respuesta anterior si llega tarde', async () => {
    let responderTarde = () => {};
    const buscarTrabajos = vi.fn<ServicioPublicaciones['buscarTrabajos']>(({ categoria }) =>
      categoria
        ? Promise.resolve(pagina({ ...TRABAJO, titulo: 'Pintar una pieza' }))
        : new Promise((resolver) => {
            responderTarde = () => resolver(pagina(TRABAJO));
          }),
    );
    conAna('/trabajar/ofertas?comuna=Macul', { buscarTrabajos });
    await titulo('Ofertas');
    expect(buscarTrabajos).toHaveBeenLastCalledWith({ categoria: null, comuna: 'Macul' });
    await userEvent.selectOptions(screen.getByLabelText('Oficio'), 'Pintura');
    expect(await screen.findByText('Pintar una pieza')).toBeVisible();
    expect(buscarTrabajos).toHaveBeenLastCalledWith({ categoria: 'Pintura', comuna: 'Macul' });
    responderTarde();
    await waitFor(() => expect(screen.queryByText('Reparar enchufe')).not.toBeInTheDocument());
  });

  it('si falla lo dice y permite reintentar', async () => {
    const buscarTrabajos = vi
      .fn()
      .mockRejectedValueOnce(falla('unavailable'))
      .mockResolvedValue(pagina(TRABAJO));
    conAna('/trabajar/ofertas', { buscarTrabajos });
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    await clic('Reintentar');
    expect(await screen.findByText('Reparar enchufe')).toBeVisible();
  });

  it('carga la página siguiente', async () => {
    conAna('/trabajar/ofertas', {
      buscarTrabajos: async () => ({
        items: [TRABAJO],
        siguiente: async () => pagina({ ...TRABAJO, id: 'dos', titulo: 'Segundo trabajo' }),
      }),
    });
    await screen.findByText('Reparar enchufe');
    await clic('Ver más');
    expect(await screen.findByText('Segundo trabajo')).toBeVisible();
    expect(screen.getByText('Reparar enchufe')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ver más' })).not.toBeInTheDocument();
  });
});

describe('publicaciones propias', () => {
  const AVISO = 'Es tu publicación';
  const aviso = (texto: string) =>
    within(screen.getByRole('article', { name: texto })).queryByText(AVISO);

  it('en Ofertas se avisa solo en las propias', async () => {
    const ajeno = { ...TRABAJO, id: 'ajeno', clientId: 'beto', titulo: 'Podar un árbol' };
    conAna('/trabajar/ofertas', { buscarTrabajos: async () => pagina(TRABAJO, ajeno) });
    await screen.findByText('Reparar enchufe');
    expect(aviso('Reparar enchufe')).toBeVisible();
    expect(aviso('Podar un árbol')).not.toBeInTheDocument();
  });

  it('en Buscar trabajadores se avisa solo en las propias', async () => {
    const ajeno = { ...OFICIO, id: 'ajeno', workerId: 'beto', titulo: 'Jardines' };
    conAna('/contratar/buscar', { buscarOficios: async () => pagina(OFICIO, ajeno) });
    await screen.findByText('Jardines');
    expect(aviso('Gasfitería a domicilio')).toBeVisible();
    expect(aviso('Jardines')).not.toBeInTheDocument();
  });

  it('un invitado no ve el aviso', async () => {
    abrirApp('/trabajar/ofertas', crearCuentasFicticias(), {
      buscarTrabajos: async () => pagina(TRABAJO),
    });
    await screen.findByText('Reparar enchufe');
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument();
  });
});

describe('publicar un trabajo', () => {
  async function completar() {
    await titulo('Publicar trabajo');
    await userEvent.type(screen.getByLabelText('Título'), 'Reparar enchufe');
    await userEvent.selectOptions(screen.getByLabelText('Oficio'), 'Electricidad');
    await userEvent.type(screen.getByLabelText('Descripción'), 'No funciona desde ayer.');
  }

  it('el monto es obligatorio y no se inventa', async () => {
    const guardarTrabajo = vi.fn().mockResolvedValue(undefined);
    conAna('/contratar/trabajos/nuevo', { guardarTrabajo });
    await completar();
    await clic('Publicar');
    expect(screen.getByLabelText('Presupuesto en pesos')).toBeInvalid();
    expect(guardarTrabajo).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Presupuesto en pesos'), '30.000');
    await clic('Publicar');
    expect(await screen.findByRole('status')).toHaveTextContent('Trabajo enviado a revisión.');
    expect(guardarTrabajo).toHaveBeenCalledWith(
      'ana',
      'id-nuevo',
      expect.objectContaining({ monto: 30000, comuna: 'Macul', fecha: null }),
      [],
    );
  });

  it('si falla, conserva lo escrito y reintenta con el mismo ID', async () => {
    const guardarTrabajo = vi
      .fn()
      .mockRejectedValueOnce(falla('unavailable'))
      .mockResolvedValue(undefined);
    let numero = 0;
    conAna('/contratar/trabajos/nuevo', { guardarTrabajo, nuevoId: () => `id-${++numero}` });
    await completar();
    await userEvent.type(screen.getByLabelText('Presupuesto en pesos'), '30000');
    await clic('Publicar');
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    expect(screen.queryByText('Trabajo enviado a revisión.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Reparar enchufe');
    await clic('Publicar');
    await screen.findByText('Trabajo enviado a revisión.');
    const ids = guardarTrabajo.mock.calls.map(([, id]) => id);
    expect(ids[0]).toBe(ids[1]);
  });

  it('un invitado debe iniciar sesión', async () => {
    abrirApp('/contratar/trabajos/nuevo', crearCuentasFicticias());
    expect(await titulo('Iniciar sesión')).toBeVisible();
  });
});

describe('mis trabajos', () => {
  it('cancela solo si el servidor lo confirma', async () => {
    const cancelarTrabajo = vi
      .fn()
      .mockRejectedValueOnce(falla('functions/unavailable'))
      .mockResolvedValue(undefined);
    const misTrabajos = vi
      .fn()
      .mockResolvedValueOnce(pagina(TRABAJO))
      .mockResolvedValue(pagina({ ...TRABAJO, status: 'CANCELLED' }));
    conAna('/contratar/trabajos', { misTrabajos, cancelarTrabajo });
    await screen.findByText('Reparar enchufe');
    await clic('Cancelar Reparar enchufe');
    const ventana = within(screen.getByRole('dialog'));
    await userEvent.click(ventana.getByRole('button', { name: 'Sí, cancelar trabajo' }));
    expect(await ventana.findByRole('alert')).toHaveTextContent('El servidor no respondió');
    expect(screen.queryByText('Trabajo cancelado.')).not.toBeInTheDocument();

    await userEvent.click(ventana.getByRole('button', { name: 'Sí, cancelar trabajo' }));
    expect(await screen.findByText('Trabajo cancelado.')).toBeVisible();
    expect(await screen.findByText('Cancelado')).toBeVisible();
    expect(screen.queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
  });

  it.each([
    ['ajeno', { clientId: 'beto' }],
    ['cancelado', { status: 'CANCELLED' as const }],
    ['dado de baja', { status: 'TAKEN_DOWN' as const }],
  ])('no abre para editar un trabajo %s', async (_caso, cambio) => {
    conAna('/contratar/trabajos/x/editar', { leerTrabajo: async () => ({ ...TRABAJO, ...cambio }) });
    expect(await screen.findByRole('alert')).toHaveTextContent('ya no se puede editar');
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument();
  });
});

describe('oficios', () => {
  it('al editar conserva las fotos que no se quitaron', async () => {
    const guardarOficio = vi.fn().mockResolvedValue(undefined);
    conAna('/trabajar/oficio/oficio-de-ana/editar', {
      leerOficio: async () => ({ ...OFICIO, fotos: ['foto-1', 'foto-2'] }),
      guardarOficio,
    });
    expect(await screen.findByLabelText('Tarifa base en pesos')).toHaveValue('30000');
    await clic('Quitar foto 1');
    await clic('Guardar cambios');
    await screen.findByText('Cambios enviados a revisión.');
    expect(guardarOficio).toHaveBeenCalledWith('ana', 'oficio-de-ana', expect.anything(), ['foto-2']);
  });

  it('se borra después de confirmar', async () => {
    const borrarOficio = vi.fn().mockResolvedValue(undefined);
    conAna('/perfil/oficios', { misOficios: async () => pagina(OFICIO), borrarOficio });
    await screen.findByText('Gasfitería a domicilio');
    await clic('Borrar Gasfitería a domicilio');
    expect(borrarOficio).not.toHaveBeenCalled();
    await clic('Sí, borrar oficio');
    expect(await screen.findByText('Oficio borrado.')).toBeVisible();
    expect(borrarOficio).toHaveBeenCalledWith('oficio-de-ana');
  });
});
