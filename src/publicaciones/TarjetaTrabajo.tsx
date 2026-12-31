import type { ReactNode } from 'react';
import { carpetaTrabajo } from '../fotos/rutas.ts';
import { formatoFecha, formatoPesos } from './formato.ts';
import { Tarjeta } from './Tarjeta.tsx';
import type { Trabajo } from './tipos.ts';

interface Props {
  trabajo: Trabajo;
  etiquetas?: string[];
  mostrarAutor?: boolean;
  acciones?: ReactNode;
}

export function TarjetaTrabajo({ trabajo, etiquetas, mostrarAutor = false, acciones }: Props) {
  return (
    <Tarjeta
      publicacion={trabajo}
      monto={formatoPesos(trabajo.monto)}
      carpetaFotos={carpetaTrabajo(trabajo)}
      etiquetas={etiquetas}
      acciones={acciones}
      detalle={
        <>
          <p>
            {trabajo.comuna}
            {mostrarAutor && ` · Publicado por ${trabajo.nombre}`}
          </p>
          <p>Fecha: {trabajo.fecha ? formatoFecha(trabajo.fecha) : 'a convenir'}</p>
        </>
      }
    />
  );
}
