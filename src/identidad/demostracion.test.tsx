import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirApp } from '../pruebas/abrirApp.tsx';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';
import { esRutInventado, leerRut } from './rut.ts';
import type { ServicioIdentidad } from './tipos.ts';

const AVISO = /no escribas datos reales/;

const abrir = (ruta: string, enviar: ServicioIdentidad['enviar'] = async () => {}) =>
  abrirApp(
    ruta,
    crearCuentasFicticias({ usuario: ANA, perfil: { ...PERFIL_ANA, verificada: false } }),
    {},
    {},
    {},
    { identidad: { nuevoId: () => 'envio-1', leer: async () => null, enviar } },
  );

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('en la demo de internet', () => {
  beforeEach(() => vi.stubEnv('VITE_ENTORNO', 'demostracion'));

  it.each(['/perfil', '/trabajar/ofertas', '/perfil/identidad'])('%s lo avisa', async (ruta) => {
    abrir(ruta);
    expect(await screen.findByText(AVISO)).toBeVisible();
  });

  it('envía dibujos y un RUT inventado, sin dejar elegir fotos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (ruta: string) => new Response(ruta)),
    );
    const enviar = vi.fn<ServicioIdentidad['enviar']>(async () => {});
    abrir('/perfil/identidad', enviar);
    const campo = await screen.findByRole<HTMLInputElement>('textbox', { name: 'RUT' });
    expect(campo).toHaveAttribute('readonly');
    expect(document.querySelector('input[type=file]')).toBeNull();

    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a revisión' }));
    await waitFor(() => expect(enviar).toHaveBeenCalledOnce());
    const datos = enviar.mock.calls[0]?.[1];
    expect(datos?.rut).toBe(leerRut(campo.value));
    expect(esRutInventado(datos?.rut ?? '')).toBe(true);
    expect(await datos?.fotos.frente.text()).toMatch(/frente\.jpg$/);
    expect(await datos?.fotos.selfie.text()).toMatch(/selfie\.jpg$/);
  });

  it('no envía nada si falla la descarga de los dibujos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    const enviar = vi.fn<ServicioIdentidad['enviar']>(async () => {});
    abrir('/perfil/identidad', enviar);
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a revisión' }));
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(enviar).not.toHaveBeenCalled();
  });
});

it('en el computador no hay aviso y se eligen las fotos', async () => {
  abrir('/perfil/identidad');
  await screen.findByRole('textbox', { name: 'RUT' });
  expect(screen.queryByText(AVISO)).toBeNull();
  expect(document.querySelectorAll('input[type=file]')).toHaveLength(3);
});
