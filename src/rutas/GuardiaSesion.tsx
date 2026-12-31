import { Navigate, Outlet, useLocation } from 'react-router';
import { ProveedorChats } from '../chats/ProveedorChats.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { PantallaCargando } from '../pantallas/PantallaCargando.tsx';
import { PantallaErrorCuenta } from '../pantallas/PantallaErrorCuenta.tsx';

const COMPLETAR = '/completar-perfil';

/** Envuelve toda la app: espera la sesión y pide completar el perfil si falta. */
export function GuardiaSesion() {
  const { estado } = useSesion();
  const { pathname } = useLocation();

  if (estado.tipo === 'cargando') return <PantallaCargando />;
  if (estado.tipo === 'error') return <PantallaErrorCuenta />;
  if (estado.tipo === 'sinPerfil' && pathname !== COMPLETAR) {
    return <Navigate to={COMPLETAR} replace />;
  }
  return (
    <ProveedorChats>
      <Outlet />
    </ProveedorChats>
  );
}

/** Para secciones personales: sin cuenta, lleva a iniciar sesión y luego vuelve. */
export function RequiereCuenta() {
  const { estado } = useSesion();
  const { pathname } = useLocation();
  if (estado.tipo !== 'activa') {
    return <Navigate to="/ingresar" replace state={{ volverA: pathname }} />;
  }
  return <Outlet />;
}
