import { useState } from 'react';
import { Boton } from '../componentes/Boton.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { useUrlFoto } from './useUrlFoto.ts';

interface Props {
  carpeta: string;
  fotos: string[];
  /** Para quien usa lector de pantalla: de qué son las fotos. */
  descripcion: string;
  tamano?: string;
}

/** Miniaturas que se abren en grande al tocarlas. */
export function GaleriaFotos({ carpeta, fotos, descripcion, tamano = 'size-20' }: Props) {
  const [ampliada, setAmpliada] = useState<{ url: string; texto: string } | null>(null);
  if (fotos.length === 0) return null;
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {fotos.map((foto, indice) => (
          <li key={foto}>
            <Miniatura
              ruta={`${carpeta}/${foto}`}
              texto={`Foto ${indice + 1} de ${descripcion}`}
              tamano={tamano}
              alAbrir={setAmpliada}
            />
          </li>
        ))}
      </ul>
      {ampliada && (
        <Dialogo titulo={ampliada.texto} alCerrar={() => setAmpliada(null)}>
          <img
            src={ampliada.url}
            alt={ampliada.texto}
            className="max-h-[70dvh] w-full object-contain"
          />
          <Boton variante="secundario" onClick={() => setAmpliada(null)}>
            Cerrar
          </Boton>
        </Dialogo>
      )}
    </>
  );
}

interface PropsMiniatura {
  ruta: string;
  texto: string;
  tamano: string;
  alAbrir: (foto: { url: string; texto: string }) => void;
}

function Miniatura({ ruta, texto, tamano, alAbrir }: PropsMiniatura) {
  const direccion = useUrlFoto(ruta);
  if (direccion.tipo !== 'lista') {
    return (
      <div className={`flex ${tamano} items-center justify-center rounded-lg bg-panel p-1 text-center text-xs text-suave`}>
        {direccion.tipo === 'error' ? 'Foto no disponible' : 'Cargando…'}
      </div>
    );
  }
  const { url } = direccion;
  return (
    <button
      type="button"
      aria-label={`Ampliar ${texto.toLowerCase()}`}
      onClick={() => alAbrir({ url, texto })}
      className="block overflow-hidden rounded-lg"
    >
      <img src={url} alt="" loading="lazy" className={`${tamano} bg-panel object-cover`} />
    </button>
  );
}
