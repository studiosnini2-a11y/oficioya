import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirApp, titulo } from '../pruebas/abrirApp.tsx';
import { ANA, crearCuentasFicticias, PERFIL_ANA } from '../pruebas/cuentasFicticias.ts';

const clic = (nombre: string | RegExp, rol = 'button') =>
  userEvent.click(screen.getByRole(rol, { name: nombre }));

const fallar = (code: string) => async () => {
  throw Object.assign(new Error(code), { code });
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('invitado', () => {
  it('parte en el ingreso, puede mirar y no entra a secciones personales', async () => {
    abrirApp('/', crearCuentasFicticias());
    await titulo('Iniciar sesión');
    await clic('Mirar como invitado');
    await titulo('¿Qué quieres hacer hoy?');
    expect(screen.getByText(/Modo invitado/)).toBeVisible();

    await clic('Abrir perfil', 'link');
    await titulo('Mi cuenta');
    expect(screen.queryByRole('link', { name: 'Datos personales' })).not.toBeInTheDocument();
  });

  it.each(['datos', 'oficios', 'identidad', 'configuracion'])(
    '/perfil/%s pide iniciar sesión',
    async (seccion) => {
      abrirApp(`/perfil/${seccion}`, crearCuentasFicticias());
      expect(await titulo('Iniciar sesión')).toBeVisible();
    },
  );

  it('tras ingresar vuelve a la sección que quería ver', async () => {
    abrirApp('/perfil/datos', crearCuentasFicticias({ perfil: PERFIL_ANA }));
    await titulo('Iniciar sesión');
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave-ficticia');
    await clic('Entrar a mi cuenta');
    expect(await titulo('Datos personales')).toBeVisible();
  });
});

describe('ingreso', () => {
  it('muestra un error claro y no deja entrar si la clave no coincide', async () => {
    abrirApp(
      '/ingresar',
      crearCuentasFicticias({ cambios: { ingresar: fallar('auth/invalid-credential') } }),
    );
    await titulo('Iniciar sesión');
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
    await clic('Entrar a mi cuenta');
    expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });

  it('cerrar la ventana de Google no es un error', async () => {
    abrirApp(
      '/ingresar',
      crearCuentasFicticias({
        cambios: { ingresarConGoogle: fallar('auth/popup-closed-by-user') },
      }),
    );
    await titulo('Iniciar sesión');
    await clic('Continuar con Google');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeEnabled(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('solo confirma el correo de recuperación si se pudo enviar', async () => {
    const enviarRecuperacion = vi
      .fn()
      .mockImplementationOnce(fallar('auth/network-request-failed'))
      .mockResolvedValue(undefined);
    abrirApp('/recuperar', crearCuentasFicticias({ cambios: { enviarRecuperacion } }));
    await titulo('Recuperar contraseña');
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await clic('Enviar enlace');
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await clic('Enviar enlace');
    expect(await screen.findByRole('status')).toHaveTextContent('te llegará el enlace');
  });
});

describe('perfil', () => {
  it('una cuenta sin perfil debe completarlo antes de seguir', async () => {
    const guardarPerfil = vi.fn().mockResolvedValue(undefined);
    abrirApp('/trabajar', crearCuentasFicticias({ usuario: ANA, cambios: { guardarPerfil } }));
    await titulo('Completa tu perfil');
    await clic('Guardar y entrar');
    expect(await screen.findByText('Elige tu comuna.')).toBeVisible();
    expect(guardarPerfil).not.toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('Comuna'), 'Ñuñoa');
    await clic('Guardar y entrar');
    await titulo('¿Qué quieres hacer hoy?');
    expect(guardarPerfil).toHaveBeenCalledWith('ana', {
      nombre: 'Ana Ficticia',
      comuna: 'Ñuñoa',
      telefono: null,
    });
  });

  it('no muestra éxito si falló al guardar', async () => {
    abrirApp(
      '/perfil/datos',
      crearCuentasFicticias({
        usuario: ANA,
        perfil: PERFIL_ANA,
        cambios: { guardarPerfil: fallar('unavailable') },
      }),
    );
    await titulo('Datos personales');
    await clic('Guardar cambios');
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tu internet');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('si no se puede leer el perfil, lo dice y permite reintentar', async () => {
    const leerPerfil = vi
      .fn()
      .mockImplementationOnce(fallar('unavailable'))
      .mockResolvedValue(PERFIL_ANA);
    abrirApp('/', crearCuentasFicticias({ usuario: ANA, cambios: { leerPerfil } }));
    await titulo('No pudimos cargar tu cuenta');
    await clic('Reintentar');
    expect(await titulo('¿Qué quieres hacer hoy?')).toBeVisible();
  });

  it('al cerrar sesión desaparecen los datos personales', async () => {
    abrirApp('/perfil', crearCuentasFicticias({ usuario: ANA, perfil: PERFIL_ANA }));
    expect(await screen.findByText('Ana Ficticia')).toBeVisible();
    await clic('Cerrar sesión');
    await screen.findByText('Estás mirando como invitado.');
    expect(screen.queryByText('Ana Ficticia')).not.toBeInTheDocument();
  });
});
