import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { crearCuentaSinVerificar, fotoFicticia, titulo } from './ayudas.ts';

/** Entre 40 y 50 millones: aún no se asignan a personas. */
function rutFicticio() {
  const numeros = String(randomInt(40_000_000, 50_000_000));
  const suma = [...numeros].reverse().reduce((s, c, i) => s + Number(c) * (2 + (i % 6)), 0);
  const resto = 11 - (suma % 11);
  return `${numeros}-${resto === 11 ? 0 : resto === 10 ? 'K' : resto}`;
}

async function enviarDocumentos(page: Page) {
  await page.getByRole('textbox', { name: 'RUT' }).fill(rutFicticio());
  const entradas = page.locator('input[type=file]');
  for (const [i, color] of ['red', 'blue', 'green'].entries()) {
    await entradas.nth(i).setInputFiles(await fotoFicticia(page, color));
    await expect(page.locator('form img')).toHaveCount(i + 1);
  }
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar a revisión' }).click();
  await expect(page.getByText('Tus documentos están en revisión')).toBeVisible();
}

test('sin verificar no se publica; la administración rechaza, aprueba y quita', async ({
  page: ana,
  browser,
}) => {
  // Un nombre distinto por prueba: el panel muestra las de todas.
  const nombre = `Ana ${randomInt(1_000_000)}`;
  const dani = await (await browser.newContext()).newPage();
  const [, correoDeDani] = await Promise.all([
    crearCuentaSinVerificar(ana, nombre, 'Macul'),
    crearCuentaSinVerificar(dani, 'Dani Administra', 'Macul'),
  ]);
  execFileSync(process.execPath, ['scripts/administrador.ts', correoDeDani]);
  const tarjeta = dani.getByRole('article', { name: nombre });

  await ana.goto('/contratar/trabajos/nuevo');
  await expect(titulo(ana, 'Primero verifica tu identidad')).toBeVisible();
  await ana.getByRole('link', { name: 'Verificar mi identidad' }).click();
  await enviarDocumentos(ana);

  await dani.goto('/perfil');
  await dani.getByRole('link', { name: 'Administración: identidades' }).click();
  // Las fotos se descargan de verdad con el permiso de administración.
  const fotos = tarjeta.getByRole('button', { name: /Ampliar/ }).locator('img');
  await expect(fotos).toHaveCount(3);
  await expect
    .poll(() => fotos.first().evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(1600);
  await tarjeta.getByRole('button', { name: /Rechazar/ }).click();
  await dani.getByLabel('Motivo').fill('La foto del carnet está borrosa.');
  await dani.getByRole('button', { name: 'Sí, rechazar' }).click();
  await expect(dani.getByRole('status')).toContainText('Rechazada.');

  await ana.reload();
  await expect(ana.getByRole('alert')).toContainText('La foto del carnet está borrosa.');
  await enviarDocumentos(ana);
  await ana.goto('/contratar/trabajos/nuevo');
  await expect(titulo(ana, 'Primero verifica tu identidad')).toBeVisible();

  await dani.reload();
  await tarjeta.getByRole('button', { name: /Aprobar/ }).click();
  await dani.getByRole('button', { name: 'Sí, aprobar' }).click();
  await expect(dani.getByRole('status')).toContainText('Aprobada');
  // Sin recargar, el formulario se abre.
  await expect(titulo(ana, 'Publicar trabajo')).toBeVisible();
  await ana.goto('/perfil');
  await expect(ana.getByText('Identidad verificada')).toBeVisible();

  await dani.getByRole('button', { name: 'Verificadas' }).click();
  await tarjeta.getByRole('button', { name: /Quitar verificación/ }).click();
  await dani.getByLabel('Motivo').fill('Nos avisaron que el carnet es de otra persona.');
  await dani.getByRole('button', { name: 'Sí, quitar' }).click();
  await expect(dani.getByRole('status')).toContainText('Verificación quitada.');
  await expect(ana.getByText('Identidad verificada')).toHaveCount(0);
});
