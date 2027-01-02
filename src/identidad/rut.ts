/** Dígito que corresponde a los números de un RUT: 0 a 9 o K. */
function digitoVerificador(numeros: string): string {
  let suma = 0;
  [...numeros].reverse().forEach((cifra, i) => {
    suma += Number(cifra) * (2 + (i % 6));
  });
  const resto = 11 - (suma % 11);
  return resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
}

/**
 * Acepta "12.345.678-5" o "123456785" y devuelve "12345678-5". Es null si el
 * dígito no coincide o si es de una empresa (desde 50 millones). La misma regla
 * está en functions/src/rut.ts, que es donde se hace cumplir.
 */
export function leerRut(texto: string): string | null {
  const limpio = texto.replace(/[\s.-]/g, '').toUpperCase();
  const partes = /^([1-9]\d{6,7})([\dK])$/.exec(limpio);
  if (!partes?.[1] || Number(partes[1]) >= 50_000_000) return null;
  return digitoVerificador(partes[1]) === partes[2] ? `${partes[1]}-${partes[2]}` : null;
}

/**
 * Desde 40 millones aún no se asignan a personas. Hasta la revisión legal, la app
 * acepta solo estos (OFICIOYA.md, sección 7). También en functions/src/rut.ts.
 */
const PRIMER_INVENTADO = 40_000_000;
export const esRutInventado = (rut: string) => Number(rut.split('-')[0]) >= PRIMER_INVENTADO;

/** Uno al azar y válido, para la demo. */
export function inventarRut(): string {
  const azar = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  const numeros = String(PRIMER_INVENTADO + (azar % 10_000_000));
  return `${numeros}-${digitoVerificador(numeros)}`;
}

/** "12345678-5" se muestra "12.345.678-5". */
export const mostrarRut = (rut: string) => rut.replace(/\B(?=(\d{3})+-)/g, '.');
