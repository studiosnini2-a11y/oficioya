import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { aprobar, crearCuenta, fotoFicticia, titulo } from './ayudas.ts';
import { sinScriptDeGoogle } from './sinGoogle.ts';

const tarjeta = (page: Page, texto: string) => page.getByRole('article').filter({ hasText: texto });

/** Comprueba que la imagen se descargó de verdad, no solo que hay una etiqueta. */
async function seVeLaFoto(page: Page, texto: string, cantidad: number) {
  const fotos = tarjeta(page, texto).getByRole('button', { name: /Ampliar/ }).locator('img');
  await expect(fotos).toHaveCount(cantidad);
  await expect
    .poll(() => fotos.first().evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(1600);
}

test('el empleador publica un trabajo; otra cuenta lo ve, lo filtra y deja de verlo al cancelar', async ({
  page: empleador,
  browser,
}) => {
  const nombre = `Reparar enchufe ${randomUUID().slice(0, 8)}`;
  await crearCuenta(empleador, 'Ana Empleadora', 'Macul');
  await empleador.goto('/contratar/trabajos');
  await empleador.getByRole('link', { name: 'Publicar trabajo' }).click();
  await empleador.getByLabel('Título').fill(nombre);
  await empleador.getByLabel('Oficio').selectOption('Electricidad');
  await empleador.getByLabel('Descripción').fill('No funciona desde ayer.\nEs el de la cocina.');
  await empleador.getByLabel('Fecha y hora').fill('2099-01-15T10:30');
  await empleador
    .locator('input[type=file]')
    .setInputFiles([await fotoFicticia(empleador, 'red'), await fotoFicticia(empleador, 'blue')]);
  await expect(empleador.getByText('2 de 3 fotos.')).toBeVisible();

  // Sin monto no se publica.
  await empleador.getByRole('button', { name: 'Publicar' }).click();
  await expect(empleador.getByLabel('Presupuesto en pesos')).toBeFocused();
  await empleador.getByLabel('Presupuesto en pesos').fill('30.000');
  await empleador.getByRole('button', { name: 'Publicar' }).click();
  await expect(empleador.getByRole('status')).toContainText('Trabajo enviado a revisión.');
  await expect(tarjeta(empleador, nombre)).toContainText('En revisión');
  await seVeLaFoto(empleador, nombre, 2);

  const trabajador = await (await browser.newContext()).newPage();
  await crearCuenta(trabajador, 'Beto Trabajador', 'Ñuñoa');
  await trabajador.goto('/trabajar/ofertas');
  await expect(trabajador.getByText(/Cargando/)).toHaveCount(0);
  await expect(tarjeta(trabajador, nombre)).toHaveCount(0);
  await aprobar(nombre);
  await trabajador.reload();
  await expect(tarjeta(trabajador, nombre)).toContainText('Publicado por Ana Empleadora');
  await expect(tarjeta(trabajador, nombre)).toContainText('$30.000');
  await seVeLaFoto(trabajador, nombre, 2);
  await trabajador.getByLabel('Oficio').selectOption('Pintura');
  await expect(tarjeta(trabajador, nombre)).toHaveCount(0);
  await trabajador.getByLabel('Oficio').selectOption('Electricidad');
  await trabajador.getByLabel('Comuna').selectOption('Macul');
  await expect(tarjeta(trabajador, nombre)).toBeVisible();
  await trabajador.reload();
  await expect(trabajador.getByLabel('Oficio')).toHaveValue('Electricidad');
  await expect(tarjeta(trabajador, nombre)).toBeVisible();

  // Otra persona no puede editarlo aunque adivine la dirección.
  const editar = empleador.getByRole('link', { name: `Editar ${nombre}` });
  await trabajador.goto((await editar.getAttribute('href')) ?? '');
  await expect(trabajador.getByRole('alert')).toContainText('ya no se puede editar');

  await editar.click();
  await expect(empleador.getByLabel('Fecha y hora')).toHaveValue('2099-01-15T10:30');
  await empleador.getByLabel('Presupuesto en pesos').fill('45000');
  await empleador.getByRole('button', { name: 'Quitar foto 1' }).click();
  await empleador.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(empleador.getByRole('status')).toContainText('Cambios enviados a revisión.');
  await expect(tarjeta(empleador, nombre)).toContainText('$45.000');
  await expect(tarjeta(empleador, nombre)).toContainText('En revisión');
  await seVeLaFoto(empleador, nombre, 1);

  await empleador.getByRole('button', { name: `Cancelar ${nombre}` }).click();
  await empleador.getByRole('button', { name: 'Sí, cancelar trabajo' }).click();
  await expect(empleador.getByRole('status')).toContainText('Trabajo cancelado.');
  await expect(tarjeta(empleador, nombre)).toContainText('Cancelado');
  await trabajador.goto('/trabajar/ofertas?oficio=Electricidad&comuna=Macul');
  await expect(trabajador.getByText(/Cargando/)).toHaveCount(0);
  await expect(tarjeta(trabajador, nombre)).toHaveCount(0);
});

test('el trabajador publica un oficio con foto de perfil; un invitado lo encuentra', async ({
  page: trabajador,
  browser,
}) => {
  const nombre = `Gasfitería ${randomUUID().slice(0, 8)}`;
  await crearCuenta(trabajador, 'Beto Trabajador', 'Ñuñoa');
  await trabajador.goto('/perfil/datos');
  await trabajador.locator('input[type=file]').setInputFiles(await fotoFicticia(trabajador, 'green'));
  await expect(trabajador.getByRole('button', { name: 'Quitar foto' })).toBeVisible();
  await trabajador.reload();
  await expect(trabajador.getByRole('button', { name: 'Quitar foto' })).toBeVisible();

  await trabajador.goto('/trabajar/oficio/nuevo');
  await trabajador.getByLabel('Título').fill(nombre);
  await trabajador.getByLabel('Oficio').selectOption('Gasfitería');
  await trabajador.getByLabel('Tarifa base en pesos').fill('25000');
  await trabajador.getByLabel('Descripción').fill('Diez años de experiencia.');
  await trabajador.locator('input[type=file]').setInputFiles(await fotoFicticia(trabajador, 'red'));
  await expect(trabajador.getByText('1 de 6 fotos.')).toBeVisible();
  await trabajador.getByRole('button', { name: 'Publicar' }).click();
  await expect(trabajador.getByRole('status')).toContainText('Oficio enviado a revisión.');
  await aprobar(nombre);

  // Verificado, el nombre ya no se cambia; lo demás sí.
  await trabajador.goto('/perfil/datos');
  await expect(trabajador.getByLabel('Nombre')).not.toBeEditable();
  await trabajador.getByLabel('Comuna').selectOption('Macul');
  await trabajador.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(trabajador.getByRole('status')).toContainText('guardados');

  const invitado = await (await browser.newContext()).newPage();
  await sinScriptDeGoogle(invitado);
  await expect(async () => {
    await invitado.goto('/contratar/buscar?oficio=Gasfiter%C3%ADa&comuna=%C3%91u%C3%B1oa');
    await expect(tarjeta(invitado, nombre)).toContainText('Beto Trabajador', { timeout: 2_000 });
  }).toPass();
  await expect(tarjeta(invitado, nombre)).toContainText('Desde $25.000');
  await seVeLaFoto(invitado, nombre, 1);
  await tarjeta(invitado, nombre).getByRole('button', { name: /Ampliar/ }).click();
  await expect(invitado.getByRole('dialog').getByRole('img')).toBeVisible();
  await invitado.keyboard.press('Escape');
  await expect(invitado.getByRole('dialog')).toHaveCount(0);
  await invitado.goto('/trabajar/oficio');
  await expect(invitado.getByText('Necesitas una cuenta')).toBeVisible();

  await trabajador.goto('/perfil/oficios');
  await expect(titulo(trabajador, 'Mis oficios')).toBeVisible();
  await trabajador.getByRole('button', { name: `Borrar ${nombre}` }).click();
  await trabajador.getByRole('button', { name: 'Sí, borrar oficio' }).click();
  await expect(trabajador.getByRole('status')).toContainText('Oficio borrado.');
  await expect(tarjeta(trabajador, nombre)).toHaveCount(0);
});
