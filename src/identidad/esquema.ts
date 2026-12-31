import { z } from 'zod';
import { leerRut } from './rut.ts';

/** El RUT y la autorización. Las fotos se revisan aparte, en el formulario. */
export const esquemaIdentidad = z.object({
  rut: z.string().transform((texto, contexto) => {
    const rut = leerRut(texto);
    if (rut) return rut;
    contexto.addIssue({
      code: 'custom',
      message: 'Revisa tu RUT: no es válido. Incluye el dígito después del guion.',
    });
    return z.NEVER;
  }),
  autoriza: z.literal('si', { error: 'Necesitamos tu autorización para revisar los documentos.' }),
});
