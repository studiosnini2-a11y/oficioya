import { describe, expect, it } from 'vitest';
import { esRutDePersona } from '../../functions/src/rut.ts';
import { leerRut, mostrarRut } from './rut.ts';

// Números que aún no se asignan a personas.
describe('RUT', () => {
  it.each(['45.000.001-9', '45000001-9', '450000019', ' 45.000.001 - 9 '])('acepta "%s"', (texto) => {
    expect(leerRut(texto)).toBe('45000001-9');
  });

  it('cada número tiene un solo dígito válido, igual en la app y en el servidor', () => {
    const vistos = new Set<string>();
    for (let n = 45_000_000; n < 45_000_200; n++) {
      const validos = [...'0123456789K'].filter((d) => leerRut(`${n}-${d}`));
      expect(validos).toEqual([...'0123456789K'].filter((d) => esRutDePersona(`${n}-${d}`)));
      expect(validos).toHaveLength(1);
      vistos.add(validos[0] ?? '');
    }
    expect(vistos.size).toBe(11);
  });

  it.each(['', '45.000.001-6', '1-9', '99.999.999-9', 'abc', '045000001-9'])(
    'rechaza "%s"',
    (texto) => {
      expect(leerRut(texto)).toBeNull();
      expect(esRutDePersona(texto)).toBe(false);
    },
  );

  it('se muestra con puntos', () => {
    expect(mostrarRut('45000001-9')).toBe('45.000.001-9');
    expect(mostrarRut('9000000-K')).toBe('9.000.000-K');
  });
});
