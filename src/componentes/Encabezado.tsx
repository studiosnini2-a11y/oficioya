import { ArrowLeft, User } from 'lucide-react';
import { Link } from 'react-router';
import { useSesion } from '../cuentas/contexto.ts';
import { Iniciales } from './Iniciales.tsx';

interface Props {
  /** Sin este dato se muestra la marca OficioYa. */
  volver?: { a: string; etiqueta: string };
  mostrarPerfil?: boolean;
}

export function Encabezado({ volver, mostrarPerfil = true }: Props) {
  const { estado } = useSesion();
  return (
    <header className="flex min-h-14 items-center justify-between rounded-xl bg-marca px-3 text-white">
      {volver ? (
        <Link
          to={volver.a}
          className="flex min-h-11 items-center gap-1.5 rounded-md pr-2 focus-visible:outline-white"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {volver.etiqueta}
        </Link>
      ) : (
        <span className="text-lg font-bold">OficioYa</span>
      )}
      {mostrarPerfil && (
        <Link
          to="/perfil"
          aria-label="Abrir perfil"
          className="flex size-11 items-center justify-center rounded-lg focus-visible:outline-white"
        >
          {estado.tipo === 'activa' ? (
            <Iniciales nombre={estado.perfil.nombre} className="size-9 bg-white text-sm text-marca" />
          ) : (
            <User aria-hidden className="size-5" />
          )}
        </Link>
      )}
    </header>
  );
}
