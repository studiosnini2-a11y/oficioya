import { z } from 'zod';

const MAXIMO = 500;

/** Estos límites se repiten en functions/src/calificar.ts. */
export const esquemaCalificacion = z.object({
  nota: z.coerce
    .number({ error: 'Toca las estrellas para poner tu nota.' })
    .int()
    .min(1)
    .max(5),
  comentario: z.string().trim().max(MAXIMO, `Usa ${MAXIMO} caracteres como máximo.`),
});
