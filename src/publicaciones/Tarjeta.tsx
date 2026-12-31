import { UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { GaleriaFotos } from '../fotos/GaleriaFotos.tsx';
import type { DatosPublicacion, Oficio, Trabajo } from './tipos.ts';

interface Props {
  publicacion: DatosPublicacion & Pick<Trabajo | Oficio, 'fotos' | 'status' | 'motivoRevision'>;
  /** Texto ya formateado, por ejemplo "$30.000". */
  monto: string;
  carpetaFotos: string;
  etiquetas?: string[];
  /** Avisa que es de quien está mirando, en las listas que ven todos. */
  esPropia?: boolean;
  /** Quién publica, fecha u otros datos propios de cada tipo. */
  detalle: ReactNode;
  acciones?: ReactNode;
}

const ETIQUETA = 'rounded-md px-2 py-0.5 text-sm font-medium';

export function Tarjeta(props: Props) {
  const { publicacion, monto, carpetaFotos, etiquetas = [], esPropia = false } = props;
  const { detalle, acciones } = props;
  return (
    <article
      aria-label={publicacion.titulo}
      className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${esPropia ? 'border-marca' : 'border-borde'}`}
    >
      {esPropia && (
        <p className="flex items-center gap-2 rounded-lg bg-marca px-3 py-2 font-semibold text-white">
          <UserCheck aria-hidden className="size-5 shrink-0" />
          Es tu publicación
        </p>
      )}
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
      {publicacion.motivoRevision && (
        <p className="rounded-lg bg-error-claro px-3 py-2 text-sm text-error whitespace-pre-line wrap-anywhere">
          <span className="font-semibold">
            {publicacion.status === 'PENDING_REVIEW' ? 'Rechazo anterior' : 'Motivo'}:
          </span>{' '}
          {publicacion.motivoRevision}
        </p>
      )}
      {acciones && <div className="flex gap-2">{acciones}</div>}
    </article>
  );
}
