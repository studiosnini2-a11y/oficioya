import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { rutas } from './rutas.tsx';

function abrir(ruta: string) {
  render(<RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />);
}

const titulo = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('navegación', () => {
  it('entra a cada modo, recorre sus pestañas y vuelve al inicio', async () => {
    const usuario = userEvent.setup();
    abrir('/');

    await usuario.click(await screen.findByRole('link', { name: /Modo trabajar/ }));
    expect(await titulo('Ofertas')).toBeVisible();
    await usuario.click(screen.getByRole('link', { name: 'Oficio' }));
    expect(await titulo('Mi oficio')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Oficio' })).toHaveAttribute('aria-current', 'page');

    await usuario.click(screen.getByRole('link', { name: 'Modo trabajar' }));
    await usuario.click(await screen.findByRole('link', { name: /Modo contratar/ }));
    expect(await titulo('Buscar trabajadores')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Oficio' })).not.toBeInTheDocument();
  });

  it.each([
    ['/trabajar/trabajos', 'Mis trabajos'],
    ['/trabajar/chats', 'Chats'],
    ['/contratar/trabajos', 'Mis trabajos'],
    ['/contratar/chats', 'Chats'],
    ['/perfil', 'Mi cuenta'],
    ['/perfil/datos', 'Datos personales'],
    ['/perfil/oficios', 'Mis oficios'],
    ['/perfil/identidad', 'Verificación de identidad'],
    ['/perfil/configuracion', 'Configuración'],
    ['/ingresar', 'Iniciar sesión'],
    ['/no-existe', 'No encontramos esta página'],
  ])('%s abre "%s"', async (ruta, esperado) => {
    abrir(ruta);
    expect(await titulo(esperado)).toBeVisible();
  });
});
