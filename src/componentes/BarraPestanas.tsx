import { NavLink } from 'react-router';
import { useChatsSinLeer } from '../chats/contexto.ts';
import type { Rol } from '../chats/partes.ts';
import type { Pestana } from '../rutas/pestanas.ts';

interface Props {
  pestanas: Pestana[];
}

/** Abajo en el celular; bajo el encabezado en pantallas grandes. */
export function BarraPestanas({ pestanas }: Props) {
  return (
    <nav
      aria-label="Secciones"
      className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 flex gap-1 rounded-xl border border-borde bg-white p-1 md:static md:order-1 md:mt-4 md:max-w-lg"
    >
      {pestanas.map(({ ruta, etiqueta, icono: Icono, sinLeerComo }) => (
        <NavLink
          key={ruta}
          to={ruta}
          replace
          className={({ isActive }) =>
            `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-xs ${
              isActive ? 'bg-exito-claro font-semibold text-exito' : 'text-suave'
            }`
          }
        >
          <span className="relative">
            <Icono aria-hidden className="size-5" />
            {sinLeerComo && <Contador rol={sinLeerComo} />}
          </span>
          {etiqueta}
        </NavLink>
      ))}
    </nav>
  );
}

function Contador({ rol }: { rol: Rol }) {
  const cantidad = useChatsSinLeer(rol);
  if (cantidad === 0) return null;
  return (
    <span className="absolute -top-1.5 left-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-exito px-1 text-[0.6875rem] font-bold text-white">
      {cantidad} <span className="sr-only">sin leer,</span>
    </span>
  );
}
