import type { Trabajo } from './tipos.ts';

export const NOMBRE_ESTADO: Record<Trabajo['status'], string> = {
  PENDING_REVIEW: 'En revisión',
  OPEN: 'Publicado',
  REJECTED: 'Rechazado',
  TAKEN_DOWN: 'Dado de baja',
  DIRECT_OFFER: 'Contratación directa',
  IN_PROGRESS: 'En curso',
  DISPUTED: 'Con reclamo',
  COMPLETED: 'Realizado',
  CANCELLED: 'Cancelado',
};

/** Aún no es público, o dejó de serlo mientras se revisa. */
export const estaEnRevision = (estado: string) =>
  estado === 'PENDING_REVIEW' || estado === 'REJECTED';

/** Su dueño lo puede editar. */
export const esEditable = (estado: string) => estado === 'OPEN' || estaEnRevision(estado);
