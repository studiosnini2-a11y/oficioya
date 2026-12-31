import type { Chat } from '../chats/tipos.ts';

/** Lo que falta en un chat abierto. Sale del estado que guardó el servidor. */
export type Avance = 'sinOferta' | 'ofertaEnviada' | 'ofertaRechazada' | 'enCurso' | 'enReclamo' | 'realizado';

export function avanceDe({ trabajoEstado, oferta }: Chat): Avance {
  if (trabajoEstado === 'COMPLETED') return 'realizado';
  if (trabajoEstado === 'DISPUTED') return 'enReclamo';
  if (trabajoEstado === 'IN_PROGRESS') return 'enCurso';
  if (!oferta) return 'sinOferta';
  return oferta.estado === 'REJECTED' ? 'ofertaRechazada' : 'ofertaEnviada';
}
