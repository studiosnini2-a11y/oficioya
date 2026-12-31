import { useEffect, useEffectEvent, useState } from 'react';
import { mensajeDeError } from '../cuentas/errores.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import type { Pagina } from './tipos.ts';

export type EstadoLista<T> =
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string | null }
  | { tipo: 'lista'; items: T[]; hayMas: boolean };

type Resultado<T> = { turno: string } & (
  | { ok: true; pagina: Pagina<T> }
  | { ok: false; error: unknown }
);

/** Carga una lista de a páginas. Vuelve a empezar cuando cambia la clave. */
export function usePaginas<T>(clave: string, pedirPrimera: () => Promise<Pagina<T>>) {
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);
  const { enviando: cargandoMas, error: errorMas, enviar } = useEnvio();
  const turno = `${intento} ${clave}`;
  const pedir = useEffectEvent(pedirPrimera);

  useEffect(() => {
    let vigente = true;
    pedir().then(
      (pagina) => vigente && setResultado({ turno, ok: true, pagina }),
      (error: unknown) => vigente && setResultado({ turno, ok: false, error }),
    );
    return () => {
      vigente = false;
    };
  }, [turno]);

  // Una respuesta de otra búsqueda no se muestra.
  const actual = resultado?.turno === turno ? resultado : null;
  let estado: EstadoLista<T> = { tipo: 'cargando' };
  if (actual?.ok) {
    const { items, siguiente } = actual.pagina;
    estado = { tipo: 'lista', items, hayMas: siguiente !== null };
  } else if (actual) {
    estado = { tipo: 'error', mensaje: mensajeDeError(actual.error) };
  }

  return {
    estado,
    cargandoMas,
    errorMas,
    recargar: () => setIntento((n) => n + 1),
    cargarMas: () =>
      enviar(async () => {
        if (!actual?.ok || !actual.pagina.siguiente) return;
        const { items } = actual.pagina;
        const nueva = await actual.pagina.siguiente();
        setResultado((ultimo) =>
          ultimo === actual
            ? { turno, ok: true, pagina: { ...nueva, items: [...items, ...nueva.items] } }
            : ultimo,
        );
      }),
  };
}
