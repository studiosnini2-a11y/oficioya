import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ProveedorSesion } from '../cuentas/ProveedorSesion.tsx';
import type { ServicioCuentas } from '../cuentas/tipos.ts';
import { rutas } from '../rutas/rutas.tsx';

export function abrirApp(ruta: string, servicio: ServicioCuentas) {
  render(
    <ProveedorSesion servicio={servicio}>
      <RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />
    </ProveedorSesion>,
  );
}

export const titulo = (name: string) => screen.findByRole('heading', { level: 1, name });
