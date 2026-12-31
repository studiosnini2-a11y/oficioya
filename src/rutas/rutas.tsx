import { Navigate, type RouteObject } from 'react-router';
import { MarcoModo } from '../componentes/MarcoModo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { PantallaBuscar } from '../pantallas/PantallaBuscar.tsx';
import { PantallaCompletarPerfil } from '../pantallas/PantallaCompletarPerfil.tsx';
import { PantallaDatos } from '../pantallas/PantallaDatos.tsx';
import { PantallaEditarOficio } from '../pantallas/PantallaEditarOficio.tsx';
import { PantallaEditarTrabajo } from '../pantallas/PantallaEditarTrabajo.tsx';
import { PantallaError } from '../pantallas/PantallaError.tsx';
import { PantallaIngresar } from '../pantallas/PantallaIngresar.tsx';
import { PantallaInicio } from '../pantallas/PantallaInicio.tsx';
import { PantallaMisTrabajos } from '../pantallas/PantallaMisTrabajos.tsx';
import { PantallaNoEncontrada } from '../pantallas/PantallaNoEncontrada.tsx';
import { PantallaOfertas } from '../pantallas/PantallaOfertas.tsx';
import { PantallaPendiente } from '../pantallas/PantallaPendiente.tsx';
import { PantallaPerfil } from '../pantallas/PantallaPerfil.tsx';
import { PantallaRecuperar } from '../pantallas/PantallaRecuperar.tsx';
import { MisOficios } from '../publicaciones/MisOficios.tsx';
import { GuardiaSesion, RequiereCuenta } from './GuardiaSesion.tsx';
import { PESTANAS_CONTRATAR, PESTANAS_TRABAJAR } from './pestanas.ts';

export const rutas: RouteObject[] = [
  {
    element: <GuardiaSesion />,
    errorElement: <PantallaError mensaje="Ocurrió un error inesperado." />,
    children: [
      { path: '/', element: <PantallaInicio /> },
      {
        path: '/trabajar',
        element: <MarcoModo titulo="Modo trabajar" pestanas={PESTANAS_TRABAJAR} />,
        children: [
          { index: true, element: <Navigate to="ofertas" replace /> },
          {
            path: 'ofertas',
            element: <PantallaOfertas />,
          },
          {
            path: 'trabajos',
            element: (
              <PantallaPendiente
                titulo="Mis trabajos"
                descripcion="Aquí verás tus postulaciones y los trabajos que tengas en curso."
              />
            ),
          },
          {
            path: 'oficio',
            element: <MisOficios titulo="Mi oficio" />,
          },
          {
            path: 'chats',
            element: (
              <PantallaPendiente
                titulo="Chats"
                descripcion="Aquí conversarás con las personas que publican trabajos."
              />
            ),
          },
        ],
      },
      {
        path: '/contratar',
        element: <MarcoModo titulo="Modo contratar" pestanas={PESTANAS_CONTRATAR} />,
        children: [
          { index: true, element: <Navigate to="buscar" replace /> },
          {
            path: 'buscar',
            element: <PantallaBuscar />,
          },
          {
            path: 'trabajos',
            element: <PantallaMisTrabajos />,
          },
          {
            path: 'chats',
            element: (
              <PantallaPendiente
                titulo="Chats"
                descripcion="Aquí conversarás con los trabajadores que postulen."
              />
            ),
          },
        ],
      },
      { path: '/perfil', element: <PantallaPerfil /> },
      { path: '/ingresar', element: <PantallaIngresar key="ingreso" modo="ingreso" /> },
      { path: '/registro', element: <PantallaIngresar key="registro" modo="registro" /> },
      { path: '/recuperar', element: <PantallaRecuperar /> },
      { path: '/completar-perfil', element: <PantallaCompletarPerfil /> },
      {
        element: <RequiereCuenta />,
        children: [
          { path: '/contratar/trabajos/nuevo', element: <PantallaEditarTrabajo key="nuevo" /> },
          { path: '/contratar/trabajos/:id/editar', element: <PantallaEditarTrabajo key="editar" /> },
          { path: '/trabajar/oficio/nuevo', element: <PantallaEditarOficio key="nuevo" /> },
          { path: '/trabajar/oficio/:id/editar', element: <PantallaEditarOficio key="editar" /> },
          { path: '/perfil/datos', element: <PantallaDatos /> },
          {
            path: '/perfil/oficios',
            element: (
              <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
                <MisOficios titulo="Mis oficios" />
              </PaginaSimple>
            ),
          },
          {
            path: '/perfil/identidad',
            element: (
              <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
                <PantallaPendiente
                  titulo="Verificación de identidad"
                  descripcion="Aquí podrás verificar tu identidad. Por ahora no envíes ningún documento."
                />
              </PaginaSimple>
            ),
          },
          {
            path: '/perfil/configuracion',
            element: (
              <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
                <PantallaPendiente
                  titulo="Configuración"
                  descripcion="Aquí podrás elegir qué avisos recibir."
                />
              </PaginaSimple>
            ),
          },
        ],
      },
      { path: '*', element: <PantallaNoEncontrada /> },
    ],
  },
];
