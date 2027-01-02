import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { crearServicioCalificaciones } from './calificaciones/servicioFirebase.ts';
import { crearServicioChats } from './chats/servicioFirebase.ts';
import { leerEntorno } from './config/entorno.ts';
import { ProveedorSesion } from './cuentas/ProveedorSesion.tsx';
import { crearServicioCuentas } from './cuentas/servicioFirebase.ts';
import './estilos/global.css';
import { conectarFirebase } from './firebase/cliente.ts';
import { crearAlmacenFotos } from './fotos/servicioFotos.ts';
import { crearServicioIdentidad } from './identidad/servicioFirebase.ts';
import { crearServicioOfertas } from './ofertas/servicioFirebase.ts';
import { PantallaError } from './pantallas/PantallaError.tsx';
import { crearServicioPublicaciones } from './publicaciones/servicioFirebase.ts';
import { crearServicioReclamos } from './reclamos/servicioFirebase.ts';
import { rutas } from './rutas/rutas.tsx';
import { ContextoServicios } from './servicios/contexto.ts';

const contenedor = document.getElementById('root');
if (!contenedor) throw new Error('Falta el elemento #root en index.html');
const raiz = createRoot(contenedor);

try {
  const firebase = conectarFirebase(leerEntorno(import.meta.env));
  const fotos = crearAlmacenFotos(firebase.storage, firebase.db);
  const cuentas = crearServicioCuentas(firebase, fotos);
  const publicaciones = crearServicioPublicaciones(firebase, fotos);
  const chats = crearServicioChats(firebase, fotos);
  const ofertas = crearServicioOfertas(firebase);
  const calificaciones = crearServicioCalificaciones(firebase);
  const identidad = crearServicioIdentidad(firebase);
  const reclamos = crearServicioReclamos(firebase);
  raiz.render(
    <StrictMode>
      <ContextoServicios
        value={{ calificaciones, chats, fotos, identidad, ofertas, publicaciones, reclamos }}
      >
        <ProveedorSesion servicio={cuentas}>
          <RouterProvider router={createBrowserRouter(rutas)} />
        </ProveedorSesion>
      </ContextoServicios>
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  raiz.render(<PantallaError mensaje="La app no está bien configurada y no puede iniciar." />);
}
