import { z } from 'zod';
import { COMUNAS } from '../cuentas/comunas.ts';
import { CATEGORIAS } from './categorias.ts';
import { formatoPesos } from './formato.ts';

const MONTO_MINIMO = 5_000;
const MONTO_MAXIMO = 10_000_000;

export const MAXIMO_FOTOS = { trabajo: 3, oficio: 6 };

const texto = (minimo: number, maximo: number) =>
  z
    .string()
    .trim()
    .min(minimo, `Escribe al menos ${minimo} caracteres.`)
    .max(maximo, `Usa ${maximo} caracteres como máximo.`);

/** Acepta "30000", "30.000" o "$ 30.000". */
const monto = z
  .string()
  .transform((valor) => valor.replace(/[\s$]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^(\d+|\d{1,3}(\.\d{3})+)$/, 'Escribe el monto en pesos, sin decimales.')
      .transform((valor) => Number(valor.replaceAll('.', ''))),
  )
  .pipe(
    z
      .number()
      .min(MONTO_MINIMO, `El mínimo es ${formatoPesos(MONTO_MINIMO)}.`)
      .max(MONTO_MAXIMO, `El máximo es ${formatoPesos(MONTO_MAXIMO)}.`),
  );

const UN_ANIO = 366 * 86_400_000;

/** Se repite en functions/src/ofertas.ts. */
const fechaAcordada = z.string().transform((valor, contexto) => {
  const rechazar = (message: string) => {
    contexto.addIssue({ code: 'custom', message });
    return z.NEVER;
  };
  if (valor === '') return rechazar('Elige la fecha y hora acordada.');
  const fecha = new Date(valor);
  const falta = fecha.getTime() - Date.now();
  if (!(falta > 0)) return rechazar('Elige una fecha y hora que no haya pasado.');
  if (falta > UN_ANIO) return rechazar('Elige una fecha dentro de un año.');
  return fecha;
});

/** Hora local del celular o computador. Vacío es "a convenir". */
const fechaFutura = z.string().transform((valor, contexto) => {
  if (valor === '') return null;
  const fecha = new Date(valor);
  if (!(fecha.getTime() > Date.now())) {
    contexto.addIssue({ code: 'custom', message: 'Elige una fecha y hora que no haya pasado.' });
    return z.NEVER;
  }
  return fecha;
});

/** Estos límites se repiten en firestore.rules, que es donde se hacen cumplir. */
export const esquemaOficio = z.object({
  titulo: texto(5, 80),
  descripcion: texto(10, 1000),
  categoria: z.enum(CATEGORIAS, { error: 'Elige un oficio.' }),
  comuna: z.enum(COMUNAS, { error: 'Elige una comuna.' }),
  monto,
});

export const esquemaTrabajo = esquemaOficio.extend({ fecha: fechaFutura });

export const esquemaOferta = z.object({ monto, fecha: fechaAcordada });

export const esquemaContratacion = esquemaOficio.extend({ fecha: fechaAcordada });
