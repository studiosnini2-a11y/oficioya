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
 * Revisa un RUT ya escrito como "12345678-K". Desde 50 millones son de empresas,
 * que no tienen carnet. Que sea válido no dice de quién es: eso se ve en el carnet.
 * La misma regla está en src/identidad/rut.ts.
 */
export function esRutDePersona(rut: string): boolean {
  const partes = /^([1-9]\d{6,7})-([\dK])$/.exec(rut);
  if (!partes?.[1]) return false;
  return Number(partes[1]) < 50_000_000 && digitoVerificador(partes[1]) === partes[2];
}
