import { X } from 'lucide-react';
import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { useEnvio } from '../cuentas/useEnvio.ts';
import type { FotoPorGuardar } from '../publicaciones/tipos.ts';
import { achicarFoto } from './achicar.ts';
import { BotonElegirFotos } from './BotonElegirFotos.tsx';
import { useUrlFoto } from './useUrlFoto.ts';

export interface FotoElegida {
  foto: FotoPorGuardar;
  /** Dirección local de una foto nueva; las guardadas la piden a Storage. */
  vista: string | null;
}

interface Props {
  etiqueta: string;
  maximo: number;
  carpeta: string;
  elegidas: FotoElegida[];
  alCambiar: (fotos: FotoElegida[]) => void;
  desactivado: boolean;
}

export function SelectorFotos(props: Props) {
  const { etiqueta, maximo, carpeta, elegidas, alCambiar, desactivado } = props;
  const { enviando: preparando, error, enviar } = useEnvio();
  const [sobraron, setSobraron] = useState(false);
  const cupo = maximo - elegidas.length;

  async function agregar(archivos: File[]) {
    setSobraron(archivos.length > cupo);
    await enviar(async () => {
      const nuevas: FotoElegida[] = [];
      // De a una: abrir varias fotos grandes a la vez agota la memoria de algunos celulares.
      for (const archivo of archivos.slice(0, cupo)) {
        const foto = await achicarFoto(archivo);
        nuevas.push({ foto, vista: URL.createObjectURL(foto) });
      }
      alCambiar([...elegidas, ...nuevas]);
    });
  }

  function quitar(elegida: FotoElegida) {
    if (elegida.vista) URL.revokeObjectURL(elegida.vista);
    setSobraron(false);
    alCambiar(elegidas.filter((otra) => otra !== elegida));
  }

  return (
    <fieldset className="flex flex-col gap-2" disabled={desactivado || preparando}>
      <legend className="mb-1 font-medium">{etiqueta}</legend>
      {elegidas.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {elegidas.map((elegida, indice) => (
            <li key={elegida.vista ?? String(elegida.foto)} className="relative">
              <Vista elegida={elegida} carpeta={carpeta} numero={indice + 1} />
              <button
                type="button"
                aria-label={`Quitar foto ${indice + 1}`}
                onClick={() => quitar(elegida)}
                className="absolute -top-2 -right-2 flex size-11 items-start justify-end"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-texto text-white">
                  <X aria-hidden className="size-4" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {cupo > 0 && (
        <BotonElegirFotos
          etiqueta={preparando ? 'Preparando fotos…' : 'Agregar fotos'}
          varias
          desactivado={desactivado || preparando}
          alElegir={agregar}
        />
      )}
      <p className="text-sm text-suave">
        {elegidas.length} de {maximo} fotos. No muestres direcciones ni documentos.
      </p>
      {sobraron && <Aviso tipo="error">Solo caben {maximo} fotos. Dejamos las primeras.</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
    </fieldset>
  );
}

function Vista({ elegida, carpeta, numero }: { elegida: FotoElegida; carpeta: string; numero: number }) {
  const guardada = typeof elegida.foto === 'string' ? `${carpeta}/${elegida.foto}` : null;
  const direccion = useUrlFoto(guardada);
  const url = elegida.vista ?? (direccion.tipo === 'lista' ? direccion.url : null);
  return url ? (
    <img src={url} alt={`Foto ${numero}`} className="size-24 rounded-lg bg-panel object-cover" />
  ) : (
    <div className="flex size-24 items-center justify-center rounded-lg bg-panel p-1 text-center text-xs text-suave">
      {direccion.tipo === 'error' ? 'Foto no disponible' : 'Cargando…'}
    </div>
  );
}
