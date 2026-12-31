import { useEffect, useState } from 'react';
import { useServicios } from '../servicios/contexto.ts';

type Estado = { tipo: 'cargando' } | { tipo: 'lista'; url: string } | { tipo: 'error' };

/** Dirección de una foto guardada. Con null no pide nada. */
export function useUrlFoto(ruta: string | null): Estado {
  const { fotos } = useServicios();
  const [resultado, setResultado] = useState<{ ruta: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!ruta) return;
    let vigente = true;
    fotos.url(ruta).then(
      (url) => vigente && setResultado({ ruta, url }),
      (error: unknown) => {
        console.error(error);
        if (vigente) setResultado({ ruta, url: null });
      },
    );
    return () => {
      vigente = false;
    };
  }, [fotos, ruta]);

  if (!resultado || resultado.ruta !== ruta) return { tipo: 'cargando' };
  return resultado.url ? { tipo: 'lista', url: resultado.url } : { tipo: 'error' };
}
