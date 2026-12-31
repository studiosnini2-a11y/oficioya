const PESOS = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});
const FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

const HORA = new Intl.DateTimeFormat('es-CL', { timeStyle: 'short' });

export const formatoPesos = (monto: number) => PESOS.format(monto);
export const formatoFecha = (fecha: Date) => FECHA.format(fecha);

const DIA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' });
export const formatoDia = (fecha: Date) => DIA.format(fecha);

/** Solo la hora si fue hoy; si no, también la fecha. */
export function formatoMomento(fecha: Date): string {
  const fueHoy = fecha.toDateString() === new Date().toDateString();
  return fueHoy ? HORA.format(fecha) : formatoFecha(fecha);
}

/** Fecha y hora local como la pide un campo datetime-local: "2027-01-15T10:30". */
export function paraCampoFecha(fecha: Date): string {
  const dos = (numero: number) => String(numero).padStart(2, '0');
  const dia = [fecha.getFullYear(), dos(fecha.getMonth() + 1), dos(fecha.getDate())].join('-');
  return `${dia}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}
