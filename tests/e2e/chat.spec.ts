import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { aprobar, crearCuenta, fotoFicticia, titulo } from './ayudas.ts';

const escribir = async (page: Page, texto: string) => {
  await page.getByLabel('Mensaje', { exact: true }).fill(texto);
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.getByLabel('Mensaje', { exact: true })).toHaveValue('');
};
const conversacion = (page: Page) => page.getByRole('region', { name: 'Mensajes' });

test('dos cuentas postulan y chatean; una tercera no puede leer', async ({
  page: empleador,
  browser,
}) => {
  const trabajo = `Reparar enchufe ${randomUUID().slice(0, 8)}`;
  await crearCuenta(empleador, 'Ana Empleadora', 'Macul');
  await empleador.goto('/contratar/trabajos/nuevo');
  await empleador.getByLabel('Título').fill(trabajo);
  await empleador.getByLabel('Oficio').selectOption('Electricidad');
  await empleador.getByLabel('Descripción').fill('No funciona desde ayer.');
  await empleador.getByLabel('Presupuesto en pesos').fill('30000');
  await empleador.getByRole('button', { name: 'Publicar' }).click();
  await expect(empleador.getByRole('status')).toContainText('Trabajo enviado a revisión.');
  await aprobar(trabajo);

  // Nadie postula a lo propio.
  await empleador.goto('/trabajar/ofertas?oficio=Electricidad&comuna=Macul');
  const propia = empleador.getByRole('article').filter({ hasText: trabajo });
  await expect(propia).toContainText('Es tu publicación');
  await expect(propia.getByRole('button', { name: /Postular/ })).toHaveCount(0);

  const trabajador = await (await browser.newContext()).newPage();
  await crearCuenta(trabajador, 'Beto Trabajador', 'Ñuñoa');
  await trabajador.goto('/trabajar/ofertas?oficio=Electricidad&comuna=Macul');
  await trabajador.getByRole('button', { name: `Postular y chatear: ${trabajo}` }).click();
  await expect(titulo(trabajador, 'Ana Empleadora')).toBeVisible();
  await expect(conversacion(trabajador)).toContainText(`Postulación a "${trabajo}" por $30.000.`);
  await escribir(trabajador, 'Hola, ¿puedo ir mañana?');

  // Al empleador le llega sin recargar.
  await empleador.getByRole('link', { name: 'Modo trabajar' }).click();
  await expect(empleador.getByRole('link', { name: /Modo contratar.*1 chat sin leer/ })).toBeVisible();
  await empleador.getByRole('link', { name: /Modo contratar/ }).click();
  await empleador.getByRole('link', { name: 'Mis trabajos' }).click();
  await empleador.getByRole('link', { name: `Ver postulantes de ${trabajo}` }).click();
  await expect(empleador.getByRole('heading', { name: `${trabajo} (1)` })).toBeVisible();
  await empleador.getByRole('link', { name: /Beto Trabajador.*2 sin leer/ }).click();
  await expect(conversacion(empleador)).toContainText('Hola, ¿puedo ir mañana?');
  await expect(empleador.getByRole('button', { name: /Retirar/ })).toHaveCount(0);

  await empleador.locator('input[type=file]').setInputFiles(await fotoFicticia(empleador, 'red'));
  await expect(empleador.getByAltText('Foto por enviar')).toBeVisible();
  await escribir(empleador, 'Sí, este es.');
  await expect(conversacion(trabajador)).toContainText('Sí, este es.');
  const foto = conversacion(trabajador).getByRole('button', { name: /Ampliar/ }).locator('img');
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1600);

  // Con muchos mensajes se queda al final y la caja para escribir sigue a la vista.
  for (let i = 1; i <= 12; i++) await escribir(trabajador, `Mensaje número ${i}`);
  await expect(conversacion(empleador).getByText('Mensaje número 12')).toBeInViewport();
  await expect(empleador.getByLabel('Mensaje', { exact: true })).toBeInViewport();
  await empleador.reload();
  await expect(conversacion(empleador).getByText('Mensaje número 12')).toBeInViewport();

  // Lo leído sigue leído al recargar.
  await empleador.goto('/contratar/chats');
  await expect(empleador.getByText('Mensaje número 12')).toBeVisible();
  await expect(empleador.getByText(/sin leer/)).toHaveCount(0);

  await trabajador.getByRole('button', { name: /Ver publicación/ }).click();
  await expect(trabajador.getByRole('dialog')).toContainText('No funciona desde ayer.');
  await trabajador.getByRole('button', { name: 'Cerrar' }).click();

  const tercera = await (await browser.newContext()).newPage();
  await crearCuenta(tercera, 'Carla Curiosa', 'Macul');
  await tercera.goto(new URL(trabajador.url()).pathname);
  await expect(tercera.getByRole('alert')).toContainText('No encontramos este chat.');
  await expect(tercera.getByText('Mensaje número')).toHaveCount(0);

  // Volver a la oferta abre el mismo chat. Luego retira la postulación.
  await trabajador.goto('/trabajar/ofertas?oficio=Electricidad&comuna=Macul');
  await trabajador.getByRole('link', { name: `Postulado · Abrir chat de ${trabajo}` }).click();
  await expect(conversacion(trabajador)).toContainText('Mensaje número 12');
  await trabajador.getByRole('button', { name: /Retirar/ }).click();
  await trabajador.getByRole('button', { name: 'Sí, retirar' }).click();
  await expect(trabajador.getByText('Ya no se puede escribir en este chat.')).toBeVisible();
  await expect(empleador.getByRole('link', { name: /Beto Trabajador.*1 sin leer/ })).toContainText(
    'Postulación retirada',
  );
});
