import type { ReactNode } from 'react';
import { EnlacePersona } from '../calificaciones/EnlacePersona.tsx';
import { Avatar } from '../fotos/Avatar.tsx';
import { carpetaOficio } from '../fotos/rutas.ts';
import { formatoPesos } from './formato.ts';
import { Tarjeta } from './Tarjeta.tsx';
import type { Oficio } from './tipos.ts';

interface Props {
  oficio: Oficio;
  etiquetas?: string[];
  esPropia?: boolean;
  mostrarAutor?: boolean;
  acciones?: ReactNode;
}

export function TarjetaOficio(props: Props) {
  const { oficio, etiquetas, esPropia, mostrarAutor = false, acciones } = props;
  return (
    <Tarjeta
      publicacion={oficio}
      monto={`Desde ${formatoPesos(oficio.monto)}`}
      carpetaFotos={carpetaOficio(oficio)}
      etiquetas={etiquetas}
      esPropia={esPropia}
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
              <EnlacePersona uid={oficio.workerId}>{oficio.nombre}</EnlacePersona> · {oficio.comuna}
            </p>
          </div>
        ) : (
          <p>{oficio.comuna}</p>
        )
      }
    />
  );
}
