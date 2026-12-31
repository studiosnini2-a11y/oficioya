import { useSearchParams } from 'react-router';
import { COMUNAS } from '../cuentas/comunas.ts';
import { CATEGORIAS } from './categorias.ts';
import type { Filtro } from './tipos.ts';

/** El filtro vive en la dirección: se conserva al recargar y al volver atrás. */
export function useFiltro() {
  const [parametros, setParametros] = useSearchParams();
  const leer = (nombre: string, opciones: readonly string[]) => {
    const valor = parametros.get(nombre);
    return valor !== null && opciones.includes(valor) ? valor : null;
  };
  const filtro: Filtro = {
    categoria: leer('oficio', CATEGORIAS),
    comuna: leer('comuna', COMUNAS),
  };

  function cambiar(nuevo: Filtro) {
    setParametros(
      {
        ...(nuevo.categoria && { oficio: nuevo.categoria }),
        ...(nuevo.comuna && { comuna: nuevo.comuna }),
      },
      { replace: true },
    );
  }

  return { filtro, cambiar, clave: `${filtro.categoria}|${filtro.comuna}` };
}
