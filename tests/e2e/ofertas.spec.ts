import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { aprobar, crearCuenta, titulo } from './ayudas.ts';

const enUnaSemana = () => {
  const fecha = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  return `${fecha}T10:30`;
};
const avance = (page: Page) => page.getByRole('group', { name: 'Avance del trabajo' });
const chatear = async (navegador: Page, nombre: string, trabajo: string) => {
  await crearCuenta(navegador, nombre, 'Macul');
  await navegador.goto('/trabajar/ofertas?oficio=Pintura&comuna=Macul');
  await navegador.getByRole('button', { name: `Postular y chatear: ${trabajo}` }).click();
  await expect(titulo(navegador, 'Ana Empleadora')).toBeVisible();
};
const ofrecer = async (page: Page, monto: string) => {
  await page.getByRole('button', { name: 'Enviar oferta' }).click();
  await page.getByLabel('Monto en pesos').fill(monto);
  await page.getByLabel('Fecha y hora acordada').fill(enUnaSemana());
  await page.getByRole('button', { name: 'Confirmar y enviar' }).click();
  await expect(avance(page)).toContainText('Oferta enviada');
};

test('oferta con fecha, un solo trabajador se la queda y ambos la terminan', async ({
  page: ana,
  browser,
}) => {
  const trabajo = `Pintar pieza ${randomUUID().slice(0, 8)}`;
  await crearCuenta(ana, 'Ana Empleadora', 'Macul');
  await ana.goto('/contratar/trabajos/nuevo');
  await ana.getByLabel('Título').fill(trabajo);
  await ana.getByLabel('Oficio').selectOption('Pintura');
  await ana.getByLabel('Descripción').fill('Una pieza de doce metros.');
  await ana.getByLabel('Presupuesto en pesos').fill('80000');
  await ana.getByRole('button', { name: 'Publicar' }).click();
  await expect(ana.getByRole('status')).toContainText('Trabajo enviado a revisión.');
  await aprobar(trabajo);

  const beto = await (await browser.newContext()).newPage();
  const carla = await (await browser.newContext()).newPage();
  await Promise.all([
    chatear(beto, 'Beto Trabajador', trabajo),
    chatear(carla, 'Carla Trabajadora', trabajo),
  ]);

  await ana.goto(new URL(carla.url()).pathname);
  await ofrecer(ana, '85000');
  await ana.goto(new URL(beto.url()).pathname);
  await ofrecer(ana, '90000');

  // Cada rol ve solo lo suyo.
  await expect(ana.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);
  await expect(avance(beto)).toContainText('$90.000');
  await expect(beto.getByRole('button', { name: /Cambiar oferta/ })).toHaveCount(0);

  await beto.getByRole('button', { name: 'Aceptar' }).click();
  await beto.getByRole('button', { name: 'Sí, aceptar' }).click();
  await expect(avance(beto)).toContainText('Trabajo en curso');
  await expect(avance(ana)).toContainText('Trabajo en curso');
  await expect(carla.getByText('Trabajo asignado a otra persona.')).toBeVisible();
  await expect(carla.getByRole('button', { name: 'Aceptar' })).toHaveCount(0);

  await beto.getByRole('button', { name: 'Marcar como realizado' }).click();
  await beto.getByRole('button', { name: 'Sí, está realizado' }).click();
  await expect(avance(beto)).toContainText('Falta que Ana Empleadora lo confirme');
  await ana.getByRole('button', { name: 'Marcar como realizado' }).click();
  await ana.getByRole('button', { name: 'Sí, está realizado' }).click();
  await expect(avance(ana)).toContainText('Trabajo realizado');
  await expect(avance(beto)).toContainText('Trabajo realizado');
  await expect(beto.getByLabel('Mensaje', { exact: true })).toBeVisible();

  await ana.goto('/contratar/trabajos');
  const tarjeta = ana.getByRole('article').filter({ hasText: trabajo });
  await expect(tarjeta).toContainText('Realizado');
  await expect(tarjeta).toContainText('$90.000');
  await beto.goto('/trabajar/ofertas?oficio=Pintura&comuna=Macul');
  await expect(titulo(beto, 'Ofertas')).toBeVisible();
  await expect(beto.getByText('Cargando…')).toHaveCount(0);
  await expect(beto.getByText(trabajo)).toHaveCount(0);
});

test('contratar directo queda solo entre los dos y se puede cancelar', async ({
  page: ana,
  browser,
}) => {
  const codigo = randomUUID().slice(0, 8);
  const beto = await (await browser.newContext()).newPage();
  await Promise.all([
    crearCuenta(ana, 'Ana Empleadora', 'Macul'),
    crearCuenta(beto, 'Beto Cerrajero', 'Macul'),
  ]);
  await beto.goto('/trabajar/oficio/nuevo');
  await beto.getByLabel('Título').fill(`Cerrajería ${codigo}`);
  await beto.getByLabel('Oficio').selectOption('Cerrajería');
  await beto.getByLabel('Descripción').fill('Abro y cambio chapas.');
  await beto.getByLabel(/en pesos/).fill('20000');
  await beto.getByRole('button', { name: 'Publicar' }).click();
  await expect(beto.getByRole('status')).toBeVisible();
  await aprobar(`Cerrajería ${codigo}`);

  await ana.goto('/contratar/buscar?oficio=Cerrajería&comuna=Macul');
  await ana.getByRole('link', { name: new RegExp(`Contratar a Beto Cerrajero.*${codigo}`) }).click();
  await expect(titulo(ana, 'Contratar a Beto Cerrajero')).toBeVisible();
  const trabajo = `Cambiar chapa ${codigo}`;
  await ana.getByLabel('Título').fill(trabajo);
  await ana.getByLabel('Descripción').fill('La chapa de la entrada se traba.');
  await ana.getByLabel('Monto en pesos').fill('35000');
  await ana.getByRole('button', { name: 'Enviar oferta' }).click();
  await expect(ana.getByText('Elige la fecha y hora acordada.')).toBeVisible();
  await ana.getByLabel('Fecha y hora acordada').fill(enUnaSemana());
  await ana.getByRole('button', { name: 'Enviar oferta' }).click();
  await expect(avance(ana)).toContainText('Oferta enviada');

  // No aparece como oferta pública, ni con la dirección directa del chat.
  const carla = await (await browser.newContext()).newPage();
  await crearCuenta(carla, 'Carla Curiosa', 'Macul');
  await carla.goto('/trabajar/ofertas?oficio=Cerrajería&comuna=Macul');
  await expect(carla.getByText('Cargando…')).toHaveCount(0);
  await expect(carla.getByText(trabajo)).toHaveCount(0);
  await carla.goto(new URL(ana.url()).pathname);
  await expect(carla.getByRole('alert')).toContainText('No encontramos este chat.');

  await beto.goto('/trabajar/trabajos');
  await expect(beto.getByRole('article', { name: trabajo })).toContainText('Oferta por responder');
  await beto.getByRole('link', { name: `Abrir chat de ${trabajo}` }).click();
  await beto.getByRole('button', { name: 'Rechazar' }).click();
  await beto.getByRole('button', { name: 'Sí, rechazar' }).click();
  await expect(avance(ana)).toContainText('Beto Cerrajero rechazó tu oferta');

  await ana.goto('/contratar/trabajos');
  await ana.getByRole('button', { name: `Cancelar ${trabajo}` }).click();
  await ana.getByRole('button', { name: 'Sí, cancelar trabajo' }).click();
  await expect(ana.getByRole('status')).toContainText('Trabajo cancelado.');
  await expect(beto.getByText('Trabajo cancelado. Ya no se puede escribir')).toBeVisible();
});
