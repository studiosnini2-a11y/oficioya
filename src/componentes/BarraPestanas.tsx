import { NavLink } from 'react-router';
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
      {pestanas.map(({ ruta, etiqueta, icono: Icono }) => (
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
          <Icono aria-hidden className="size-5" />
          {etiqueta}
        </NavLink>
      ))}
    </nav>
  );
}
