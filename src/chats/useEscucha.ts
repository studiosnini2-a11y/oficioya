import { useEffect, useEffectEvent, useState } from 'react';
import type { Oyente } from './tipos.ts';

export type EstadoEscucha<T> =
  | { tipo: 'cargando' }
  | { tipo: 'error'; error: unknown }
  | { tipo: 'lista'; datos: T };

/**
 * Mantiene datos al día mientras la pantalla está abierta. Al pedir más
 * (otro límite) sigue mostrando los anteriores hasta que llegan los nuevos.
 */
export function useEscucha<T>(
  clave: string,
  limite: number,
  escuchar: (oyente: Oyente<T>) => () => void,
) {
  const [intento, setIntento] = useState(0);
  const [recibido, setRecibido] = useState<{ clave: string; estado: EstadoEscucha<T> } | null>(null);
  const conectar = useEffectEvent(escuchar);

  useEffect(
    () =>
      conectar({
        alRecibir: (datos) => setRecibido({ clave, estado: { tipo: 'lista', datos } }),
        alFallar: (error) => {
          console.error(error);
          setRecibido({ clave, estado: { tipo: 'error', error } });
        },
      }),
    [clave, limite, intento],
  );

  const estado: EstadoEscucha<T> =
    recibido?.clave === clave ? recibido.estado : { tipo: 'cargando' };
  return {
    estado,
    reintentar() {
      setRecibido(null);
      setIntento((n) => n + 1);
    },
  };
}
