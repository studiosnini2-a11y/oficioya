import { z } from 'zod';
import { esRutInventado, leerRut } from './rut.ts';

/** El RUT y la autorización. Las fotos se revisan aparte, en el formulario. */
export const esquemaIdentidad = z.object({
  rut: z.string().transform((texto, contexto) => {
    const rut = leerRut(texto);
    if (rut && esRutInventado(rut)) return rut;
    contexto.addIssue({
      code: 'custom',
      message: rut
        ? 'Versión de prueba: usa un RUT inventado, como 45.000.001-9. No aceptamos RUT reales.'
        : 'Revisa tu RUT: no es válido. Incluye el dígito después del guion.',
    });
    return z.NEVER;
  }),
  autoriza: z.literal('si', { error: 'Necesitamos tu autorización para revisar los documentos.' }),
});
