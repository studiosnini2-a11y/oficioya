import { useId } from 'react';
import { COMUNAS } from '../cuentas/comunas.ts';
import { CATEGORIAS } from './categorias.ts';
import type { Filtro } from './tipos.ts';

interface Props {
  filtro: Filtro;
  alCambiar: (filtro: Filtro) => void;
}

export function Filtros({ filtro, alCambiar }: Props) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      <Selector
        etiqueta="Oficio"
        todas="Todos"
        opciones={CATEGORIAS}
        valor={filtro.categoria}
        alCambiar={(categoria) => alCambiar({ ...filtro, categoria })}
      />
      <Selector
        etiqueta="Comuna"
        todas="Todas"
        opciones={COMUNAS}
        valor={filtro.comuna}
        alCambiar={(comuna) => alCambiar({ ...filtro, comuna })}
      />
    </div>
  );
}

interface PropsSelector {
  etiqueta: string;
  todas: string;
  opciones: readonly string[];
  valor: string | null;
  alCambiar: (valor: string | null) => void;
}

function Selector({ etiqueta, todas, opciones, valor, alCambiar }: PropsSelector) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {etiqueta}
      </label>
      <select
        id={id}
        value={valor ?? ''}
        onChange={(evento) => alCambiar(evento.target.value || null)}
        className="min-h-12 w-full rounded-lg border border-borde bg-white px-3 text-base"
      >
        <option value="">{todas}</option>
        {opciones.map((opcion) => (
          <option key={opcion}>{opcion}</option>
        ))}
      </select>
    </div>
  );
}
