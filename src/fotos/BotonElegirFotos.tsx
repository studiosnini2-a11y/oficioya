import { ImagePlus } from 'lucide-react';

interface Props {
  etiqueta: string;
  varias?: boolean;
  desactivado: boolean;
  alElegir: (archivos: File[]) => void;
}

/** Abre la cámara o la galería del celular. */
export function BotonElegirFotos({ etiqueta, varias = false, desactivado, alElegir }: Props) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-borde bg-white px-4 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca ${
        desactivado ? 'pointer-events-none opacity-60' : 'active:bg-panel'
      }`}
    >
      <ImagePlus aria-hidden className="size-5 text-marca" />
      {etiqueta}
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
