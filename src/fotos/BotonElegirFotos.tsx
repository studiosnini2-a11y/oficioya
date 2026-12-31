import { ImagePlus } from 'lucide-react';

interface Props {
  etiqueta: string;
  varias?: boolean;
  /** Muestra solo el ícono; la etiqueta queda para lectores de pantalla. */
  soloIcono?: boolean;
  desactivado: boolean;
  alElegir: (archivos: File[]) => void;
}

/** Abre la cámara o la galería del celular. */
export function BotonElegirFotos(props: Props) {
  const { etiqueta, varias = false, soloIcono = false, desactivado, alElegir } = props;
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-borde bg-white font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca ${soloIcono ? 'size-12 shrink-0' : 'px-4'} ${
        desactivado ? 'pointer-events-none opacity-60' : 'active:bg-panel'
      }`}
    >
      <ImagePlus aria-hidden className="size-5 text-marca" />
      <span className={soloIcono ? 'sr-only' : undefined}>{etiqueta}</span>
      <input
        type="file"
        accept="image/*"
        multiple={varias}
        disabled={desactivado}
        className="sr-only"
        onChange={(evento) => {
          const archivos = [...(evento.target.files ?? [])];
          // Así se puede volver a elegir la misma foto.
          evento.target.value = '';
          if (archivos.length > 0) alElegir(archivos);
        }}
      />
    </label>
  );
}
