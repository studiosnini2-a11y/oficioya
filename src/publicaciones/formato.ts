const PESOS = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});
const FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' });

export const formatoPesos = (monto: number) => PESOS.format(monto);
export const formatoFecha = (fecha: Date) => FECHA.format(fecha);

/** Fecha y hora local como la pide un campo datetime-local: "2027-01-15T10:30". */
export function paraCampoFecha(fecha: Date): string {
  const dos = (numero: number) => String(numero).padStart(2, '0');
  const dia = [fecha.getFullYear(), dos(fecha.getMonth() + 1), dos(fecha.getDate())].join('-');
  return `${dia}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}
