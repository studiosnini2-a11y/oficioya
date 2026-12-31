import { useLocation } from 'react-router';

/** Mensaje que dejó la pantalla anterior, por ejemplo "Trabajo publicado.". */
export function useAvisoDeNavegacion(): string | null {
  const estado = useLocation().state as { aviso?: unknown } | null;
  return typeof estado?.aviso === 'string' ? estado.aviso : null;
}
