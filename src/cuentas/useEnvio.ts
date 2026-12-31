import { useState } from 'react';
import { mensajeDeError } from './errores.ts';

/** Ejecuta una acción mostrando si está en curso y su error, si falla. */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Devuelve true solo si la acción terminó bien. */
  async function enviar(accion: () => Promise<void>): Promise<boolean> {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      return true;
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      return false;
    } finally {
      setEnviando(false);
    }
  }

  return { enviando, error, enviar };
}
