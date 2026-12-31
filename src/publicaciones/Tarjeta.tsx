import type { ReactNode } from 'react';
import { GaleriaFotos } from '../fotos/GaleriaFotos.tsx';
import type { DatosPublicacion } from './tipos.ts';

interface Props {
  publicacion: DatosPublicacion & { fotos: string[] };
  /** Texto ya formateado, por ejemplo "$30.000". */
  monto: string;
  carpetaFotos: string;
  etiquetas?: string[];
  /** Quién publica, fecha u otros datos propios de cada tipo. */
  detalle: ReactNode;
  acciones?: ReactNode;
}

const ETIQUETA = 'rounded-md px-2 py-0.5 text-sm font-medium';

export function Tarjeta(props: Props) {
  const { publicacion, monto, carpetaFotos, etiquetas = [], detalle, acciones } = props;
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <span className={`${ETIQUETA} bg-exito-claro text-exito`}>{publicacion.categoria}</span>
          {etiquetas.map((etiqueta) => (
            <span key={etiqueta} className={`${ETIQUETA} bg-panel text-suave`}>
              {etiqueta}
            </span>
          ))}
        </div>
        <span className="shrink-0 text-lg font-bold text-marca">{monto}</span>
      </div>
      <div>
        <h2 className="text-lg font-semibold wrap-anywhere">{publicacion.titulo}</h2>
        <div className="mt-0.5 text-suave wrap-anywhere">{detalle}</div>
      </div>
      <p className="whitespace-pre-line wrap-anywhere">{publicacion.descripcion}</p>
      <GaleriaFotos
        carpeta={carpetaFotos}
        fotos={publicacion.fotos}
        descripcion={publicacion.titulo}
      />
      {acciones && <div className="flex gap-2">{acciones}</div>}
    </article>
  );
}
