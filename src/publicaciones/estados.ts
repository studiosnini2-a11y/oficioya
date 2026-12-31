import type { Trabajo } from './tipos.ts';

export const NOMBRE_ESTADO: Record<Trabajo['status'], string> = {
  OPEN: 'Publicado',
  DIRECT_OFFER: 'Contratación directa',
  IN_PROGRESS: 'En curso',
  DISPUTED: 'Con reclamo',
  COMPLETED: 'Realizado',
  CANCELLED: 'Cancelado',
};
