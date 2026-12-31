import { expect, test } from '@playwright/test';
import { CLAVE, crearCuenta, escribirAcceso, titulo } from './ayudas.ts';

const EMULADOR_AUTH = 'http://127.0.0.1:9099';
test('registro, perfil que persiste, cierre de sesión y nuevo ingreso', async ({ page }) => {
  const correo = await crearCuenta(page, 'Ana Ficticia', 'Macul');

  await page.goto('/perfil/datos');
  await expect(page.getByLabel('Nombre')).toHaveValue('Ana Ficticia');
  await expect(page.getByLabel('Comuna')).toHaveValue('Macul');
  await expect(page.getByLabel(/Teléfono/)).toHaveValue('+56911111111');

  await page.getByLabel('Comuna').selectOption('Ñuñoa');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('status')).toContainText('guardados');
  await page.reload();
  await expect(page.getByLabel('Comuna')).toHaveValue('Ñuñoa');

  await page.goto('/perfil');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByText('Estás mirando como invitado.')).toBeVisible();

  await page.goto('/ingresar');
  await escribirAcceso(page, correo, 'otra-clave', 'Entrar a mi cuenta');
  await expect(page.getByRole('alert')).toContainText('no coinciden');
  await escribirAcceso(page, correo, CLAVE, 'Entrar a mi cuenta');
  await expect(titulo(page, '¿Qué quieres hacer hoy?')).toBeVisible();

  // Recuperar la contraseña genera un enlace real en el emulador.
  await page.goto('/recuperar');
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByRole('status')).toBeVisible();
  const respuesta = await page.request.get(
    `${EMULADOR_AUTH}/emulator/v1/projects/demo-oficioya/oobCodes`,
  );
  const { oobCodes } = (await respuesta.json()) as {
    oobCodes: { email: string; requestType: string }[];
  };
  expect(oobCodes).toContainEqual(
    expect.objectContaining({ email: correo, requestType: 'PASSWORD_RESET' }),
  );
});
