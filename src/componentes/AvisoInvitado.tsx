import { Link } from 'react-router';
import { useSesion } from '../cuentas/contexto.ts';

export function AvisoInvitado() {
  const { estado } = useSesion();
  if (estado.tipo !== 'invitado') return null;
  return (
    <p className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-lg border border-borde bg-white px-3 text-sm text-suave">
      Modo invitado: solo puedes mirar.
      <Link to="/ingresar" className="flex min-h-11 items-center font-semibold text-marca underline">
        Iniciar sesión
      </Link>
    </p>
  );
}
