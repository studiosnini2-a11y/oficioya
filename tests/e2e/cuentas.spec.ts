import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { sinScriptDeGoogle } from './sinGoogle.ts';

const EMULADOR_AUTH = 'http://127.0.0.1:9099';
const CLAVE = 'clave-ficticia-1';

const titulo = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

async function completarPerfil(page: Page, nombre: string, comuna: string, telefono: string) {
  await expect(titulo(page, 'Completa tu perfil')).toBeVisible();
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Comuna').selectOption(comuna);
  await page.getByLabel(/Teléfono/).fill(telefono);
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(titulo(page, '¿Qué quieres hacer hoy?')).toBeVisible();
}

async function escribirAcceso(page: Page, correo: string, clave: string, boton: string) {
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByLabel('Contraseña').fill(clave);
  await page.getByRole('button', { name: boton }).click();
}

test('registro, perfil que persiste, cierre de sesión y nuevo ingreso', async ({ page }) => {
  const correo = `prueba-${randomUUID()}@example.com`;
  await sinScriptDeGoogle(page);
  await page.goto('/registro');
  await escribirAcceso(page, correo, CLAVE, 'Registrarme');
  await completarPerfil(page, 'Ana Ficticia', 'Macul', '9 1111 1111');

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
