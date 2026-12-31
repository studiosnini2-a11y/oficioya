import { useEffect, useEffectEvent, useState } from 'react';
import { mensajeDeError } from '../cuentas/errores.ts';

type Estado<T> =
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string | null }
  | { tipo: 'lista'; valor: T | null };

/** Lee una publicación para editarla. Sin ID, no lee nada: es una nueva. */
export function usePublicacion<T>(
  id: string | undefined,
  leer: (id: string) => Promise<T | null>,
): Estado<T> {
  const [estado, setEstado] = useState<Estado<T>>(
    id ? { tipo: 'cargando' } : { tipo: 'lista', valor: null },
  );
  const pedir = useEffectEvent(leer);

  useEffect(() => {
    if (!id) return;
    let vigente = true;
    pedir(id).then(
      (valor) => vigente && setEstado({ tipo: 'lista', valor }),
      (error: unknown) => vigente && setEstado({ tipo: 'error', mensaje: mensajeDeError(error) }),
    );
    return () => {
      vigente = false;
    };
  }, [id]);

  return estado;
}
