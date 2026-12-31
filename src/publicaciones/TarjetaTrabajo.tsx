import type { ReactNode } from 'react';
import { EnlacePersona } from '../calificaciones/EnlacePersona.tsx';
import { carpetaTrabajo } from '../fotos/rutas.ts';
import { formatoFecha, formatoPesos } from './formato.ts';
import { Tarjeta } from './Tarjeta.tsx';
import type { Trabajo } from './tipos.ts';

interface Props {
  trabajo: Trabajo;
  etiquetas?: string[];
  esPropia?: boolean;
  mostrarAutor?: boolean;
  acciones?: ReactNode;
}

export function TarjetaTrabajo(props: Props) {
  const { trabajo, etiquetas, esPropia, mostrarAutor = false, acciones } = props;
  const { monto, fecha } = trabajo.acuerdo ?? trabajo;
  return (
    <Tarjeta
      publicacion={trabajo}
      monto={formatoPesos(monto)}
      carpetaFotos={carpetaTrabajo(trabajo)}
      etiquetas={etiquetas}
      esPropia={esPropia}
      acciones={acciones}
      detalle={
        <>
          <p>
            {trabajo.comuna}
            {mostrarAutor && (
              <>
                {' '}
                · Publicado por <EnlacePersona uid={trabajo.clientId}>{trabajo.nombre}</EnlacePersona>
              </>
            )}
          </p>
          <p>
            {trabajo.acuerdo ? 'Fecha acordada' : 'Fecha'}: {fecha ? formatoFecha(fecha) : 'a convenir'}
          </p>
        </>
      }
    />
  );
}
