import { useEffect, useState } from 'react';
import { Boton } from '../componentes/Boton.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { useServicios } from '../servicios/contexto.ts';
import { NOMBRE_DOCUMENTO, type Documento, type Identidad } from './tipos.ts';

interface Props {
  identidad: Identidad;
  documento: Documento;
}

/** Un documento por revisar. Se amplía al tocarlo y no queda guardado en el equipo. */
export function FotoRevision({ identidad, documento }: Props) {
  const { identidad: servicio } = useServicios();
  const [url, setUrl] = useState<string | 'error' | null>(null);
  const [ampliada, setAmpliada] = useState(false);
  const nombre = NOMBRE_DOCUMENTO[documento];

  useEffect(() => {
    let vigente = true;
    let local: string | null = null;
    servicio.verDocumento(identidad, documento).then(
      (foto) => {
        if (!vigente) return;
        local = URL.createObjectURL(foto);
        setUrl(local);
      },
      (error: unknown) => {
        console.error(error);
        if (vigente) setUrl('error');
      },
    );
    return () => {
      vigente = false;
      if (local) URL.revokeObjectURL(local);
    };
  }, [servicio, identidad, documento]);

  return (
    <figure className="flex flex-col gap-1">
      {url === null || url === 'error' ? (
        <div className="flex h-28 items-center justify-center rounded-lg bg-panel p-1 text-center text-xs text-suave">
          {url ? 'Foto no disponible' : 'Cargando…'}
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Ampliar ${nombre.toLowerCase()} de ${identidad.nombre}`}
          onClick={() => setAmpliada(true)}
          className="overflow-hidden rounded-lg"
        >
          <img src={url} alt="" className="h-28 w-full bg-panel object-cover" />
        </button>
      )}
      <figcaption className="text-center text-xs text-suave">{nombre}</figcaption>
      {ampliada && url && (
        <Dialogo titulo={nombre} alCerrar={() => setAmpliada(false)}>
          <img src={url} alt={nombre} className="max-h-[70dvh] w-full object-contain" />
          <Boton variante="secundario" onClick={() => setAmpliada(false)}>
            Cerrar
          </Boton>
        </Dialogo>
      )}
    </figure>
  );
}
