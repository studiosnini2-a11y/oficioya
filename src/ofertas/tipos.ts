export interface DatosOferta {
  /** Pesos chilenos, sin decimales. */
  monto: number;
  /** La fecha acordada es obligatoria. */
  fecha: Date;
}

export interface Oferta extends DatosOferta {
  /** Cambia con cada oferta: el servidor sabe así cuál se está respondiendo. */
  id: string;
  estado: 'SENT' | 'ACCEPTED' | 'REJECTED';
}

/** Todo lo hace el servidor. Cada función termina solo cuando quedó guardado. */
export interface ServicioOfertas {
  /** Reemplaza la anterior si aún no la aceptan. */
  enviar(trabajoId: string, workerId: string, datos: DatosOferta): Promise<void>;
  responder(trabajoId: string, ofertaId: string, acepta: boolean): Promise<void>;
  marcarRealizado(trabajoId: string): Promise<void>;
}
