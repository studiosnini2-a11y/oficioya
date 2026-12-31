import { describe, expect, it } from 'vitest';
import { esquemaPerfil, esquemaRegistro, validarFormulario } from './esquemas.ts';

function formulario(datos: Record<string, string>) {
  const resultado = new FormData();
  for (const [clave, valor] of Object.entries(datos)) resultado.set(clave, valor);
  return resultado;
}

const perfil = (cambios: Record<string, string>) =>
  validarFormulario(
    esquemaPerfil,
    formulario({ nombre: 'Ana', comuna: 'Macul', telefono: '', ...cambios }),
  );

describe('esquemaPerfil', () => {
  it.each([
    ['9 1111 1111', '+56911111111'],
    ['+56 9 1111 1111', '+56911111111'],
    ['56911111111', '+56911111111'],
    ['(2) 2111-1111', '+56221111111'],
    ['  ', null],
  ])('guarda el teléfono "%s" como %s', (escrito, guardado) => {
    expect(perfil({ telefono: escrito })).toMatchObject({ ok: true, datos: { telefono: guardado } });
  });

  it.each(['1234', '91111111a', '+54 9 1111 1111', '811111111111'])(
    'rechaza el teléfono "%s"',
    (telefono) => {
      expect(perfil({ telefono })).toMatchObject({
        ok: false,
        errores: { telefono: expect.any(String) },
      });
    },
  );

  it('quita espacios del nombre y exige nombre y comuna', () => {
    expect(perfil({ nombre: '  Ana  ' })).toMatchObject({ datos: { nombre: 'Ana' } });
    expect(perfil({ nombre: '   ', comuna: '' })).toEqual({
      ok: false,
      errores: { nombre: 'Escribe tu nombre.', comuna: 'Elige tu comuna.' },
    });
  });
});

it('el registro exige un correo válido y una contraseña de 8 caracteres', () => {
  expect(
    validarFormulario(esquemaRegistro, formulario({ correo: 'ana', clave: '1234567' })),
  ).toEqual({
    ok: false,
    errores: { correo: 'Escribe un correo válido.', clave: 'Usa al menos 8 caracteres.' },
  });
});
