import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { leerEntorno } from './config/entorno.ts';
import './estilos/global.css';
import { conectarFirebase } from './firebase/cliente.ts';
import { PantallaError } from './pantallas/PantallaError.tsx';
import { rutas } from './rutas/rutas.tsx';

const contenedor = document.getElementById('root');
if (!contenedor) throw new Error('Falta el elemento #root en index.html');
const raiz = createRoot(contenedor);

try {
  conectarFirebase(leerEntorno(import.meta.env));
  raiz.render(
    <StrictMode>
      <RouterProvider router={createBrowserRouter(rutas)} />
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  raiz.render(<PantallaError mensaje="La app no está bien configurada y no puede iniciar." />);
}
