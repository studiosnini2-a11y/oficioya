import { expect, test } from '@playwright/test';
import { sinScriptDeGoogle } from './sinGoogle.ts';

test('recorre la app sin errores ni desborde horizontal', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  await sinScriptDeGoogle(page);

  const visitas = ['/', '/trabajar', '/contratar', '/perfil', '/ingresar', '/registro', '/recuperar'];
  for (const ruta of visitas) {
    await page.goto(ruta);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const desborde = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desborde, `desborde en ${ruta}`).toBe(0);
  }

  await page.goto('/trabajar');
  await page.getByRole('link', { name: 'Chats' }).click();
  await expect(page).toHaveURL('/trabajar/chats');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Chats' })).toBeVisible();
  expect(errores).toEqual([]);
});
