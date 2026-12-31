import { useLocation } from 'react-router';
import { EnlaceBoton } from './EnlaceBoton.tsx';

/** Reemplaza una sección personal cuando se mira como invitado. */
export function PideCuenta({ para }: { para: string }) {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto mt-4 w-full max-w-sm py-6 text-center">
      <p className="mb-4 text-suave">Necesitas una cuenta para {para}.</p>
      <EnlaceBoton to="/ingresar" state={{ volverA: pathname }}>
        Iniciar sesión
      </EnlaceBoton>
    </div>
  );
}
