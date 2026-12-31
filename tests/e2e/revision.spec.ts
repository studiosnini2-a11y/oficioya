import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { crearCuenta, fotoFicticia, titulo } from './ayudas.ts';

const OFERTAS = '/trabajar/ofertas?oficio=Mudanzas+y+fletes&comuna=Macul';
const tarjeta = (page: Page, name: string) => page.getByRole('article', { name });
const panel = async (page: Page, ver: string) => {
  await page.goto(`/administracion/publicaciones?ver=${ver}`);
  await expect(titulo(page, 'Publicaciones')).toBeVisible();
};
const seOfrece = async (page: Page, name: string, veces: number) => {
  await page.goto(OFERTAS);
  await expect(titulo(page, 'Ofertas')).toBeVisible();
  await expect(page.getByText('Cargando…')).toHaveCount(0);
  await expect(tarjeta(page, name)).toHaveCount(veces);
};

test('la administración rechaza, aprueba lo corregido y da de baja', async ({
  page: ana,
  browser,
}) => {
  const trabajo = `Mover un sofá ${randomUUID().slice(0, 8)}`;
  const beto = await (await browser.newContext()).newPage();
  const dani = await (await browser.newContext()).newPage();
  const [, , correoDeDani] = await Promise.all([
    crearCuenta(ana, 'Ana Empleadora', 'Macul'),
    crearCuenta(beto, 'Beto Fletero', 'Macul'),
    crearCuenta(dani, 'Dani Administra', 'Macul'),
  ]);

  // Sin permiso, el panel no existe.
  await dani.goto('/administracion/publicaciones');
  await expect(titulo(dani, 'No encontramos esta página')).toBeVisible();
  execFileSync(process.execPath, ['scripts/administrador.ts', correoDeDani]);

  await ana.goto('/contratar/trabajos/nuevo');
  await ana.getByLabel('Título').fill(trabajo);
  await ana.getByLabel('Oficio').selectOption('Mudanzas y fletes');
  await ana.getByLabel('Descripción').fill('Llámame al número de siempre.');
  await ana.getByLabel('Presupuesto en pesos').fill('40000');
  await ana.locator('input[type=file]').setInputFiles(await fotoFicticia(ana, 'red'));
  await expect(ana.getByText('1 de 3 fotos.')).toBeVisible();
  await ana.getByRole('button', { name: 'Publicar' }).click();
  await expect(ana.getByRole('status')).toContainText('Trabajo enviado a revisión.');
  await seOfrece(beto, trabajo, 0);

  await dani.goto('/perfil');
  await dani.getByRole('link', { name: 'Administración: publicaciones' }).click();
  const foto = tarjeta(dani, trabajo).getByRole('button', { name: /Ampliar/ }).locator('img');
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1600);
  await dani.getByRole('button', { name: `Rechazar ${trabajo}` }).click();
  await dani.getByLabel('Motivo').fill('No pidas que te llamen: usa el chat.');
  await dani.getByRole('button', { name: 'Sí, rechazar' }).click();
  await expect(dani.getByRole('status')).toContainText('Rechazada.');

  await ana.goto('/contratar/trabajos');
  await expect(tarjeta(ana, trabajo)).toContainText('No pidas que te llamen: usa el chat.');
  await ana.getByRole('link', { name: `Editar ${trabajo}` }).click();
  await ana.getByLabel('Descripción').fill('Es de tres cuerpos, desde un primer piso.');
  await ana.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(ana.getByRole('status')).toContainText('Cambios enviados a revisión.');

  await panel(dani, 'revision');
  await expect(tarjeta(dani, trabajo)).toContainText('Es de tres cuerpos');
  await dani.getByRole('button', { name: `Aprobar ${trabajo}` }).click();
  await expect(dani.getByRole('status')).toContainText('ya está publicada');
  await seOfrece(beto, trabajo, 1);
  await beto.getByRole('button', { name: `Postular y chatear: ${trabajo}` }).click();
  await expect(titulo(beto, 'Ana Empleadora')).toBeVisible();

  // Editar algo ya aprobado lo devuelve a revisión, sin cerrar el chat.
  await ana.goto('/contratar/trabajos');
  await ana.getByRole('link', { name: `Editar ${trabajo}` }).click();
  await ana.getByLabel('Presupuesto en pesos').fill('45000');
  await ana.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(beto.getByText('Publicación en revisión')).toBeVisible();
  await expect(beto.getByLabel('Mensaje', { exact: true })).toBeVisible();
  await panel(dani, 'revision');
  await dani.getByRole('button', { name: `Aprobar ${trabajo}` }).click();
  await expect(dani.getByRole('status')).toContainText('ya está publicada');
  await expect(beto.getByText('Publicación en revisión')).toHaveCount(0);

  await dani.getByLabel('Estado').selectOption('Publicadas');
  await dani.getByRole('button', { name: `Dar de baja ${trabajo}` }).click();
  await dani.getByLabel('Motivo').fill('Nos avisaron que es un engaño.');
  await dani.getByRole('button', { name: 'Sí, dar de baja' }).click();
  await expect(dani.getByRole('status')).toContainText('Dada de baja.');
  await expect(beto.getByText('Publicación dada de baja. Ya no se puede escribir')).toBeVisible();
  await seOfrece(beto, trabajo, 0);
  await ana.goto('/contratar/trabajos');
  await expect(tarjeta(ana, trabajo)).toContainText('Nos avisaron que es un engaño.');
  await expect(ana.getByRole('link', { name: `Editar ${trabajo}` })).toHaveCount(0);
});
