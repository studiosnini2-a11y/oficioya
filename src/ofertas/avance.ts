import type { Chat } from '../chats/tipos.ts';
import { estaEnRevision } from '../publicaciones/estados.ts';

/** Lo que falta en un chat abierto. Sale del estado que guardó el servidor. */
export type Avance = 'enRevision' | 'sinOferta' | 'ofertaEnviada' | 'ofertaRechazada' | 'enCurso' | 'enReclamo' | 'realizado';

export function avanceDe({ trabajoEstado, oferta }: Chat): Avance {
  if (trabajoEstado === 'COMPLETED') return 'realizado';
  if (trabajoEstado === 'DISPUTED') return 'enReclamo';
  if (trabajoEstado === 'IN_PROGRESS') return 'enCurso';
  if (estaEnRevision(trabajoEstado)) return 'enRevision';
  if (!oferta) return 'sinOferta';
  return oferta.estado === 'REJECTED' ? 'ofertaRechazada' : 'ofertaEnviada';
}
