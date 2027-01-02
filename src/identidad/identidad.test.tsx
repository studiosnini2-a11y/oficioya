import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { pagina, TRABAJO } from '../pruebas/publicacionesFicticias.ts';
import type { Identidad, ServicioIdentidad } from './tipos.ts';

vi.mock('../fotos/achicar.ts', () => ({ achicarFoto: async (archivo: Blob) => archivo }));

const IDENTIDAD: Identidad = {
  id: 'beto',
  envioId: 'envio-1',
  nombre: 'Beto Ficticio',
  rut: '45000001-9',
  status: 'PENDING',
  motivoRevision: null,
  enviadoEn: new Date('2026-12-30T15:00:00Z'),
};
const MOTIVO = 'La foto está borrosa.';

interface Opciones {
  verificada?: boolean;
  administra?: boolean;
  observarVerificacion?: (uid: string, alCambiar: (v: boolean) => void) => () => void;
}

const abrir = (
  ruta: string,
  identidad: Partial<ServicioIdentidad> = {},
  { verificada = false, administra = false, observarVerificacion }: Opciones = {},
) =>
  abrirApp(
    ruta,
    crearCuentasFicticias({
      usuario: ANA,
      perfil: { ...PERFIL_ANA, verificada },
      ...(observarVerificacion && { cambios: { observarVerificacion } }),
    }),
    { buscarTrabajos: async () => pagina({ ...TRABAJO, clientId: 'otra' }) },
    {},
    {},
    { identidad, reclamos: { esAdministracion: async () => administra } },
  );
const clic = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => 'blob:ficticia');
  URL.revokeObjectURL = vi.fn();
});

describe('sin identidad verificada', () => {
  it.each([
    '/contratar/trabajos/nuevo',
    '/contratar/trabajos/x/editar',
    '/contratar/directo/x',
    '/trabajar/oficio/nuevo',
    '/trabajar/oficio/x/editar',
  ])('%s la pide antes', async (ruta) => {
    abrir(ruta);
    expect(await titulo('Primero verifica tu identidad')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Verificar mi identidad' })).toHaveAttribute(
      'href',
      '/perfil/identidad',
    );
  });

  it('puede mirar las ofertas, pero no postular', async () => {
    abrir('/trabajar/ofertas');
    expect(await screen.findByText('Reparar enchufe')).toBeVisible();
    expect(screen.getByRole('link', { name: /Verifica tu identidad para postular/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Postular/ })).not.toBeInTheDocument();
  });

  it('al aprobarla, la app se entera sin recargar', async () => {
    let avisar: (verificada: boolean) => void = () => {};
    abrir('/contratar/trabajos/nuevo', {}, {
      observarVerificacion(_uid, alCambiar) {
        avisar = alCambiar;
        return () => {};
      },
    });
    await titulo('Primero verifica tu identidad');
    act(() => avisar(true));
    expect(await titulo('Publicar trabajo')).toBeVisible();
  });
});

describe('enviar documentos', () => {
  const elegir = async () => {
    for (const nombre of [/: carnet por delante/, /: carnet por detrás/, /: selfie/]) {
      const foto = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
      await userEvent.upload(screen.getByLabelText(nombre), foto);
    }
  };

  it('exige RUT válido, las tres fotos y la autorización', async () => {
    const enviar = vi.fn();
    abrir('/perfil/identidad', { enviar });
    await userEvent.type(await screen.findByLabelText('RUT'), '45.000.001-6');
    await clic('Enviar a revisión');
    expect(screen.getByLabelText('RUT')).toBeInvalid();
    expect(screen.getAllByText('Falta esta foto.')).toHaveLength(3);
    expect(screen.getByRole('checkbox')).toBeInvalid();
    expect(enviar).not.toHaveBeenCalled();
  });

  it('si falla no muestra éxito, y al reintentar usa el mismo envío', async () => {
    const enviar = vi
      .fn()
      .mockRejectedValueOnce({ code: 'functions/unavailable' })
      .mockResolvedValue(undefined);
    const leer = vi
      .fn()
      .mockResolvedValueOnce({ ...IDENTIDAD, id: 'ana', status: 'REJECTED', motivoRevision: MOTIVO })
      .mockResolvedValue({ ...IDENTIDAD, id: 'ana' });
    abrir('/perfil/identidad', { enviar, leer });
    expect(await screen.findByText(new RegExp(MOTIVO))).toBeVisible();
    await userEvent.type(screen.getByLabelText('RUT'), '45.000.001-9');
    await elegir();
    await userEvent.click(screen.getByRole('checkbox'));
    await clic('Enviar a revisión');
    expect(await screen.findByText(/El servidor no respondió/)).toBeVisible();
    expect(screen.queryByText(/están en revisión/)).not.toBeInTheDocument();
    await clic('Enviar a revisión');
    expect(await screen.findByText('Tus documentos están en revisión')).toBeVisible();
    expect(enviar).toHaveBeenCalledTimes(2);
    for (const llamada of enviar.mock.calls) {
      expect(llamada).toEqual(['envio-nuevo', expect.objectContaining({ rut: '45000001-9' })]);
    }
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('ya verificada, no pide nada y el nombre queda fijo', async () => {
    abrir('/perfil/identidad', {}, { verificada: true });
    expect(await screen.findByText('Identidad verificada')).toBeVisible();
    expect(screen.queryByLabelText('RUT')).not.toBeInTheDocument();
    abrir('/perfil/datos', {}, { verificada: true });
    expect(await screen.findByLabelText('Nombre')).toHaveAttribute('readonly');
  });
});

describe('panel de identidades', () => {
  it('no existe para quien no administra', async () => {
    const listar = vi.fn();
    abrir('/administracion/identidades', { listar });
    expect(await titulo('No encontramos esta página')).toBeVisible();
    expect(listar).not.toHaveBeenCalled();
  });

  it('muestra los documentos y aprueba tras confirmar', async () => {
    const revisar = vi.fn().mockResolvedValue(undefined);
    const listar = vi.fn().mockResolvedValueOnce(pagina(IDENTIDAD)).mockResolvedValue(pagina());
    abrir('/administracion/identidades', { listar, revisar }, { administra: true });
    const tarjeta = within(await screen.findByRole('article', { name: 'Beto Ficticio' }));
    expect(tarjeta.getByText('RUT 45.000.001-9')).toBeVisible();
    expect(await tarjeta.findAllByRole('button', { name: /Ampliar/ })).toHaveLength(3);
    await clic('Aprobar a Beto Ficticio');
    expect(revisar).not.toHaveBeenCalled();
    await clic('Sí, aprobar');
    expect(await screen.findByText('No hay identidades por revisar')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Aprobada');
    expect(revisar).toHaveBeenCalledExactlyOnceWith(IDENTIDAD, { decision: 'aprobar' });
  });

  it('si el servidor no la aprueba, lo dice', async () => {
    const error = Object.assign(new Error('Ya hay otra cuenta verificada con este RUT.'), {
      code: 'functions/failed-precondition',
    });
    abrir(
      '/administracion/identidades',
      { listar: async () => pagina(IDENTIDAD), revisar: vi.fn().mockRejectedValue(error) },
      { administra: true },
    );
    await screen.findByRole('article');
    await clic('Aprobar a Beto Ficticio');
    await clic('Sí, aprobar');
    expect(await screen.findByRole('alert')).toHaveTextContent('otra cuenta verificada');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('quitar una verificación exige un motivo y no vuelve a pedir las fotos', async () => {
    const revisar = vi.fn().mockResolvedValue(undefined);
    const verDocumento = vi.fn();
    const aprobada = { ...IDENTIDAD, status: 'APPROVED' as const };
    abrir(
      '/administracion/identidades?ver=APPROVED',
      { listar: async () => pagina(aprobada), revisar, verDocumento },
      { administra: true },
    );
    await screen.findByRole('article');
    await clic('Quitar verificación a Beto Ficticio');
    await clic('Sí, quitar');
    expect(revisar).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Motivo'), MOTIVO);
    await clic('Sí, quitar');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Verificación quitada'));
    expect(revisar).toHaveBeenCalledWith(aprobada, { decision: 'rechazar', motivo: MOTIVO });
    expect(verDocumento).not.toHaveBeenCalled();
  });
});
