const FECHA = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Santiago',
});

export const enPesos = (monto: number) => `$${monto.toLocaleString('es-CL')}`;
/** El servidor no está en Chile: la hora se escribe siempre en hora de Santiago. */
export const enFecha = (fecha: Date) => FECHA.format(fecha);
