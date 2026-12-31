import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { ServicioCalificaciones } from '../calificaciones/tipos.ts';
import type { ServicioChats } from '../chats/tipos.ts';
import { ProveedorSesion } from '../cuentas/ProveedorSesion.tsx';
import type { ServicioCuentas } from '../cuentas/tipos.ts';
import type { ServicioIdentidad } from '../identidad/tipos.ts';
import type { ServicioOfertas } from '../ofertas/tipos.ts';
import type { ServicioPublicaciones } from '../publicaciones/tipos.ts';
import type { ServicioReclamos } from '../reclamos/tipos.ts';
import { rutas } from '../rutas/rutas.tsx';
import { ContextoServicios } from '../servicios/contexto.ts';
import { crearChatsFicticios } from './chatsFicticios.ts';
import { crearPublicacionesFicticias, pagina } from './publicacionesFicticias.ts';

interface Otros {
  calificaciones?: Partial<ServicioCalificaciones>;
  identidad?: Partial<ServicioIdentidad>;
  reclamos?: Partial<ServicioReclamos>;
}

export function abrirApp(
  ruta: string,
  servicio: ServicioCuentas,
  publicaciones: Partial<ServicioPublicaciones> = {},
  chats: Partial<ServicioChats> = {},
  ofertas: Partial<ServicioOfertas> = {},
  { calificaciones, identidad, reclamos }: Otros = {},
) {
  const servicios = {
    calificaciones: {
      calificar: async () => {},
      leerPersona: async () => null,
      recibidas: async () => pagina<never>(),
      ...calificaciones,
    },
    identidad: {
      nuevoId: () => 'envio-nuevo',
      leer: async () => null,
      enviar: async () => {},
      listar: async () => pagina<never>(),
      verDocumento: async () => new Blob(['foto']),
      revisar: async () => {},
      ...identidad,
    },
    reclamos: {
      cancelarEnCurso: async () => {},
      abrir: async () => {},
      esAdministracion: async () => false,
      listar: async () => pagina<never>(),
      leer: async () => null,
      resolver: async () => {},
      ...reclamos,
    },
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
