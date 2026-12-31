import { Navigate, type RouteObject } from 'react-router';
import { RequiereIdentidad } from '../identidad/RequiereIdentidad.tsx';
import { MarcoModo } from '../componentes/MarcoModo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { PantallaBuscar } from '../pantallas/PantallaBuscar.tsx';
import { PantallaChat } from '../pantallas/PantallaChat.tsx';
import { PantallaChats } from '../pantallas/PantallaChats.tsx';
import { PantallaIdentidad } from '../pantallas/PantallaIdentidad.tsx';
import { PantallaIdentidades } from '../pantallas/PantallaIdentidades.tsx';
import { PantallaCompletarPerfil } from '../pantallas/PantallaCompletarPerfil.tsx';
import { PantallaContratar } from '../pantallas/PantallaContratar.tsx';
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
import { PantallaPersona } from '../pantallas/PantallaPersona.tsx';
import { PantallaPostulaciones } from '../pantallas/PantallaPostulaciones.tsx';
import { PantallaReclamo } from '../pantallas/PantallaReclamo.tsx';
import { PantallaReclamos } from '../pantallas/PantallaReclamos.tsx';
import { PantallaRecuperar } from '../pantallas/PantallaRecuperar.tsx';
import { PantallaRevision } from '../pantallas/PantallaRevision.tsx';
import { MisOficios } from '../publicaciones/MisOficios.tsx';
import { SoloAdministracion } from '../reclamos/SoloAdministracion.tsx';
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
            element: <PantallaPostulaciones />,
          },
          {
            path: 'oficio',
            element: <MisOficios titulo="Mi oficio" />,
          },
          {
            path: 'chats',
            element: <PantallaChats rol="trabajador" />,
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
            element: <PantallaChats rol="empleador" />,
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
          { path: '/chats/:id', element: <PantallaChat /> },
          { path: '/personas/:uid', element: <PantallaPersona /> },
          {
            element: <SoloAdministracion />,
            children: [
              { path: '/administracion/publicaciones', element: <PantallaRevision /> },
              { path: '/administracion/identidades', element: <PantallaIdentidades /> },
              { path: '/administracion/reclamos', element: <PantallaReclamos /> },
              { path: '/administracion/reclamos/:id', element: <PantallaReclamo /> },
            ],
          },
          {
            element: <RequiereIdentidad />,
            children: [
              { path: '/contratar/directo/:oficioId', element: <PantallaContratar /> },
              { path: '/contratar/trabajos/nuevo', element: <PantallaEditarTrabajo key="nuevo" /> },
              {
                path: '/contratar/trabajos/:id/editar',
                element: <PantallaEditarTrabajo key="editar" />,
              },
              { path: '/trabajar/oficio/nuevo', element: <PantallaEditarOficio key="nuevo" /> },
              { path: '/trabajar/oficio/:id/editar', element: <PantallaEditarOficio key="editar" /> },
            ],
          },
          { path: '/perfil/datos', element: <PantallaDatos /> },
          {
            path: '/perfil/oficios',
            element: (
              <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
                <MisOficios titulo="Mis oficios" />
              </PaginaSimple>
            ),
          },
          { path: '/perfil/identidad', element: <PantallaIdentidad /> },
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
