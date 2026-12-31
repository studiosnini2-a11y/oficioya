import { describe, expect, it } from 'vitest';
import { validarFormulario } from '../cuentas/esquemas.ts';
import { esquemaTrabajo } from './esquemas.ts';
import { paraCampoFecha } from './formato.ts';

function validar(cambios: Record<string, string>) {
  const formulario = new FormData();
  const datos = {
    titulo: 'Reparar enchufe',
    descripcion: 'El enchufe de la cocina no funciona.',
    categoria: 'Electricidad',
    comuna: 'Ñuñoa',
    monto: '30000',
    fecha: '',
    ...cambios,
  };
  for (const [clave, valor] of Object.entries(datos)) formulario.set(clave, valor);
  return validarFormulario(esquemaTrabajo, formulario);
}

describe('esquemaTrabajo', () => {
  it.each([
    ['30000', 30000],
    ['30.000', 30000],
    ['$ 1.250.000', 1250000],
    ['5000', 5000],
  ])('acepta el monto "%s"', (monto, esperado) => {
    expect(validar({ monto })).toMatchObject({ ok: true, datos: { monto: esperado } });
  });

  it.each(['', '-5000', '4999', '30000,5', '30.00', '10.000.001', 'treinta mil', '3e4'])(
    'rechaza el monto "%s"',
    (monto) => {
      expect(validar({ monto })).toMatchObject({ ok: false, errores: { monto: expect.any(String) } });
    },
  );

  it('la fecha es opcional, pero no puede haber pasado', () => {
    expect(validar({})).toMatchObject({ ok: true, datos: { fecha: null } });
    const manana = new Date(Date.now() + 86_400_000);
    manana.setSeconds(0, 0);
    expect(validar({ fecha: paraCampoFecha(manana) })).toMatchObject({
      ok: true,
      datos: { fecha: manana },
    });
    expect(validar({ fecha: '2020-01-01T10:00' })).toMatchObject({ ok: false });
    expect(validar({ fecha: 'mañana' })).toMatchObject({ ok: false });
  });

  it('dice qué falta en cada campo', () => {
    expect(validar({ titulo: ' ', categoria: '', comuna: 'Atlantis' })).toMatchObject({
      ok: false,
      errores: {
        titulo: expect.any(String),
        categoria: 'Elige un oficio.',
        comuna: 'Elige una comuna.',
      },
    });
  });
});
