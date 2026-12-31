import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { leerEntorno } from './config/entorno.ts';
import { ProveedorSesion } from './cuentas/ProveedorSesion.tsx';
import { crearServicioCuentas } from './cuentas/servicioFirebase.ts';
import './estilos/global.css';
import { conectarFirebase } from './firebase/cliente.ts';
import { PantallaError } from './pantallas/PantallaError.tsx';
import { rutas } from './rutas/rutas.tsx';

const contenedor = document.getElementById('root');
if (!contenedor) throw new Error('Falta el elemento #root en index.html');
const raiz = createRoot(contenedor);

try {
  const cuentas = crearServicioCuentas(conectarFirebase(leerEntorno(import.meta.env)));
  raiz.render(
    <StrictMode>
      <ProveedorSesion servicio={cuentas}>
        <RouterProvider router={createBrowserRouter(rutas)} />
      </ProveedorSesion>
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  raiz.render(<PantallaError mensaje="La app no está bien configurada y no puede iniciar." />);
}
