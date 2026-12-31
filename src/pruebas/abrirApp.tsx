import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { ServicioChats } from '../chats/tipos.ts';
import { ProveedorSesion } from '../cuentas/ProveedorSesion.tsx';
import type { ServicioCuentas } from '../cuentas/tipos.ts';
import type { ServicioOfertas } from '../ofertas/tipos.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';
import { rutas } from '../rutas/rutas.tsx';
import { ContextoServicios } from '../servicios/contexto.ts';
import { crearChatsFicticios } from './chatsFicticios.ts';
import { crearPublicacionesFicticias } from './publicacionesFicticias.ts';

export function abrirApp(
  ruta: string,
  servicio: ServicioCuentas,
  publicaciones: Partial<ServicioPublicaciones> = {},
  chats: Partial<ServicioChats> = {},
  ofertas: Partial<ServicioOfertas> = {},
) {
  const servicios = {
    chats: crearChatsFicticios(chats),
    fotos: { url: async (foto: string) => `https://fotos.example/${foto}` },
    ofertas: {
      enviar: async () => {},
      responder: async () => {},
      marcarRealizado: async () => {},
      ...ofertas,
    },
    publicaciones: crearPublicacionesFicticias(publicaciones),
  };
  render(
    <ContextoServicios value={servicios}>
      <ProveedorSesion servicio={servicio}>
        <RouterProvider router={createMemoryRouter(rutas, { initialEntries: [ruta] })} />
      </ProveedorSesion>
    </ContextoServicios>,
  );
}

export const titulo = (name: string) => screen.findByRole('heading', { level: 1, name });
