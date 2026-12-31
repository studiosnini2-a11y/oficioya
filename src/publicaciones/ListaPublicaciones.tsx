import type { ReactNode } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import type { usePaginas } from './usePaginas.ts';

interface Props<T> {
  paginas: ReturnType<typeof usePaginas<T>>;
  vacio: { titulo: string; detalle: string };
  /** Deja fuera algunas publicaciones de la lista. */
  mostrar?: (item: T) => boolean;
  children: (item: T) => ReactNode;
}

export function ListaPublicaciones<T extends { id: string }>(props: Props<T>) {
  const { paginas, vacio, mostrar = () => true, children } = props;
  const { estado, cargandoMas, errorMas, cargarMas, recargar } = paginas;

  if (estado.tipo === 'cargando') {
    return <p className="py-10 text-center text-suave">Cargando…</p>;
  }
  if (estado.tipo === 'error') {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <Aviso tipo="error">{estado.mensaje}</Aviso>
        <Boton variante="secundario" onClick={recargar}>
          Reintentar
        </Boton>
      </div>
    );
  }

  const visibles = estado.items.filter(mostrar);
  return (
    <>
      {visibles.length > 0 ? (
        <ul className="mt-4 grid items-start gap-3 md:grid-cols-2">
          {visibles.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      ) : (
        !estado.hayMas && (
          <div className="px-4 py-10 text-center">
            <p className="font-semibold">{vacio.titulo}</p>
            <p className="mt-1 text-suave">{vacio.detalle}</p>
          </div>
        )
      )}
      {estado.hayMas && (
        <div className="mt-4 flex flex-col gap-3">
          {errorMas && <Aviso tipo="error">{errorMas}</Aviso>}
          <Boton variante="secundario" disabled={cargandoMas} onClick={cargarMas}>
            {cargandoMas ? 'Cargando…' : 'Ver más'}
          </Boton>
        </div>
      )}
    </>
  );
}
