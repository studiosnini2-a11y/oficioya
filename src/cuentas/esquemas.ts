import { z } from 'zod';
import { COMUNAS } from './comunas.ts';

const CLAVE_MINIMA = 8;

const correo = z.string().trim().pipe(z.email('Escribe un correo válido.'));

export const esquemaIngreso = z.object({
  correo,
  clave: z.string().min(1, 'Escribe tu contraseña.'),
});

export const esquemaRegistro = z.object({
  correo,
  clave: z.string().min(CLAVE_MINIMA, `Usa al menos ${CLAVE_MINIMA} caracteres.`),
});

export const esquemaRecuperacion = z.object({ correo });

/** Acepta "9 1234 5678" o "+56 9 1234 5678" y guarda "+56912345678". Vacío es null. */
const telefono = z.string().transform((texto, contexto) => {
  const limpio = texto.replace(/[\s().-]/g, '');
  if (limpio === '') return null;
  const partes = /^(?:\+?56)?([2-9]\d{8})$/.exec(limpio);
  if (!partes) {
    contexto.addIssue({ code: 'custom', message: 'Escribe los 9 números, por ejemplo 9 1234 5678.' });
    return z.NEVER;
  }
  return `+56${partes[1]}`;
});

/** Estos límites se repiten en firestore.rules, que es donde se hacen cumplir. */
export const esquemaPerfil = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'Escribe tu nombre.')
    .max(60, 'Usa 60 caracteres como máximo.'),
  comuna: z.enum(COMUNAS, { error: 'Elige tu comuna.' }),
  telefono,
});

export type ErroresCampos = Record<string, string | undefined>;

type Validacion<T> = { ok: true; datos: T } | { ok: false; errores: ErroresCampos };

/** Valida un formulario y deja, por cada campo, su primer error. */
export function validarFormulario<T>(esquema: z.ZodType<T>, formulario: FormData): Validacion<T> {
  const resultado = esquema.safeParse(Object.fromEntries(formulario));
  if (resultado.success) return { ok: true, datos: resultado.data };

  const errores: ErroresCampos = {};
  for (const problema of resultado.error.issues) {
    errores[String(problema.path[0])] ??= problema.message;
  }
  return { ok: false, errores };
}
