import { z } from 'zod';

/** Se repiten en functions/src/abrirReclamo.ts. */
export const MOTIVOS = [
  'No llegó',
  'El trabajo quedó mal o incompleto',
  'Problema con el pago',
  'Mal trato',
  'Otro',
] as const;

/** Los mismos límites en functions/src. */
const explicacion = z
  .string()
  .trim()
  .min(10, 'Escribe al menos 10 caracteres.')
  .max(500, 'Usa 500 caracteres como máximo.');

export const esquemaCancelacion = z.object({ motivo: explicacion });

export const esquemaRevision = z.object({ motivo: explicacion });

export const esquemaReclamo = z.object({
  motivo: z.enum(MOTIVOS, { error: 'Elige un motivo.' }),
  detalle: explicacion,
});

export const esquemaResolucion = z.object({
  resultado: z.enum(['COMPLETED', 'CANCELLED'], { error: 'Elige cómo queda el trabajo.' }),
  califican: z.enum(['ambos', 'empleador', 'trabajador', 'ninguno'], {
    error: 'Elige quién puede calificar.',
  }),
  explicacion,
});
