import type { ReactNode } from 'react';
import { Avatar } from '../fotos/Avatar.tsx';
import { carpetaOficio } from '../fotos/rutas.ts';
import { formatoPesos } from './formato.ts';
import { Tarjeta } from './Tarjeta.tsx';
import type { Oficio } from './tipos.ts';

interface Props {
  oficio: Oficio;
  etiquetas?: string[];
  mostrarAutor?: boolean;
  acciones?: ReactNode;
}

export function TarjetaOficio({ oficio, etiquetas, mostrarAutor = false, acciones }: Props) {
  return (
    <Tarjeta
      publicacion={oficio}
      monto={`Desde ${formatoPesos(oficio.monto)}`}
      carpetaFotos={carpetaOficio(oficio)}
      etiquetas={etiquetas}
      acciones={acciones}
      detalle={
        mostrarAutor ? (
          <div className="mt-1 flex items-center gap-2">
            <Avatar
              uid={oficio.workerId}
              nombre={oficio.nombre}
              foto={oficio.foto}
              className="size-10 bg-marca text-sm text-white"
            />
            <p>
              {oficio.nombre} · {oficio.comuna}
            </p>
          </div>
        ) : (
          <p>{oficio.comuna}</p>
        )
      }
    />
  );
}
