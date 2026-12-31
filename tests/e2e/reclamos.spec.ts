import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { aprobar, crearCuenta, titulo } from './ayudas.ts';

const enUnaSemana = () =>
  `${new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)}T10:30`;
const avance = (page: Page) => page.getByRole('group', { name: 'Avance del trabajo' });

/** Ana contrata directo a Beto, que acepta. Las dos páginas quedan en el chat. */
async function trabajoEnCurso(ana: Page, beto: Page, codigo: string) {
  await Promise.all([
    crearCuenta(ana, 'Ana Empleadora', 'Macul'),
    crearCuenta(beto, 'Beto Pintor', 'Macul'),
  ]);
  await beto.goto('/trabajar/oficio/nuevo');
  await beto.getByLabel('Título').fill(`Pintura ${codigo}`);
  await beto.getByLabel('Oficio').selectOption('Pintura');
  await beto.getByLabel('Descripción').fill('Pinto interiores y fachadas.');
  await beto.getByLabel(/en pesos/).fill('20000');
  await beto.getByRole('button', { name: 'Publicar' }).click();
  await expect(beto.getByRole('status')).toBeVisible();
  await aprobar(`Pintura ${codigo}`);

  await ana.goto('/contratar/buscar?oficio=Pintura&comuna=Macul');
  await ana.getByRole('link', { name: new RegExp(`Contratar a Beto Pintor.*${codigo}`) }).click();
  await ana.getByLabel('Título').fill(`Pintar ${codigo}`);
  await ana.getByLabel('Descripción').fill('Una pieza de doce metros.');
  await ana.getByLabel('Monto en pesos').fill('80000');
  await ana.getByLabel('Fecha y hora acordada').fill(enUnaSemana());
  await ana.getByRole('button', { name: 'Enviar oferta' }).click();
  await expect(avance(ana)).toContainText('Oferta enviada');
  await beto.goto(new URL(ana.url()).pathname);
  await beto.getByRole('button', { name: 'Aceptar' }).click();
  await beto.getByRole('button', { name: 'Sí, aceptar' }).click();
  await expect(avance(ana)).toContainText('Trabajo en curso');
}

test('al terminar, ambos se califican y queda en el perfil', async ({ page: ana, browser }) => {
  const beto = await (await browser.newContext()).newPage();
  await trabajoEnCurso(ana, beto, randomUUID().slice(0, 8));
  for (const page of [beto, ana]) {
    await page.getByRole('button', { name: 'Marcar como realizado' }).click();
    await page.getByRole('button', { name: 'Sí, está realizado' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await ana.getByRole('button', { name: 'Calificar a Beto Pintor' }).click();
  // Se toca la estrella, no el campo escondido.
  await ana.locator('label', { has: ana.getByRole('radio', { name: '4 estrellas' }) }).click();
  await ana.getByLabel(/Comentario/).fill('Muy puntual y ordenado.');
  await ana.getByRole('button', { name: 'Enviar calificación' }).click();
  await expect(avance(ana)).toContainText('Ya calificaste a Beto Pintor.');
  await expect(beto.getByRole('region', { name: 'Mensajes' })).toContainText(
    'Ana Empleadora dejó una calificación.',
  );

  await ana.getByRole('link', { name: 'Beto Pintor' }).click();
  await expect(titulo(ana, 'Beto Pintor')).toBeVisible();
  await expect(ana.getByText('4,0')).toBeVisible();
  await expect(ana.getByText('1 calificación')).toBeVisible();
  await ana.reload();
  await expect(ana.getByText('Muy puntual y ordenado.')).toBeVisible();
  await ana.getByRole('link', { name: 'Volver' }).click();
  await expect(avance(ana)).toContainText('Ya calificaste');
  await expect(ana.getByRole('button', { name: /Calificar/ })).toHaveCount(0);
});

test('cancelar en curso, reclamar y resolver desde administración', async ({
  page: ana,
  browser,
}) => {
  const codigo = randomUUID().slice(0, 8);
  const beto = await (await browser.newContext()).newPage();
  const dani = await (await browser.newContext()).newPage();
  const [, correoDeDani] = await Promise.all([
    trabajoEnCurso(ana, beto, codigo),
    crearCuenta(dani, 'Dani Administra', 'Macul'),
  ]);

  await ana.getByRole('button', { name: 'Tengo un problema' }).click();
  await ana.getByRole('button', { name: 'Cancelar el trabajo' }).click();
  await ana.getByLabel('¿Por qué lo cancelas?').fill('No llegó a la hora acordada.');
  await ana.getByRole('button', { name: 'Sí, cancelar trabajo' }).click();
  await expect(beto.getByText('Ya no se puede escribir')).toBeVisible();

  await beto.getByRole('button', { name: /abrir reclamo/ }).click();
  await beto.getByLabel('Motivo').selectOption('Otro');
  await beto.getByLabel('¿Qué pasó?').fill('Sí llegué y pinté la pieza.');
  await beto.getByRole('button', { name: 'Abrir reclamo', exact: true }).click();
  await expect(avance(beto)).toContainText('Reclamo en revisión');
  await expect(avance(ana)).toContainText('Reclamo en revisión');
  await beto.getByLabel('Mensaje', { exact: true }).fill('Mandé las fotos ayer.');
  await beto.getByRole('button', { name: /Enviar/ }).click();

  // Sin permiso, el panel no existe.
  await dani.goto('/administracion/reclamos');
  await expect(titulo(dani, 'No encontramos esta página')).toBeVisible();
  execFileSync(process.execPath, ['scripts/administrador.ts', correoDeDani]);
  await dani.goto('/perfil');
  await dani.getByRole('link', { name: 'Administración: reclamos' }).click();
  await dani.getByRole('link', { name: `Ver reclamo de Pintar ${codigo}` }).click();
  await expect(dani.getByRole('region', { name: 'Datos del reclamo' })).toContainText(
    'Beto Pintor reclama: Otro',
  );
  await expect(dani.getByRole('region', { name: 'Mensajes' })).toContainText('Mandé las fotos ayer.');
  await dani.getByRole('button', { name: /Ver publicación/ }).click();
  await expect(dani.getByRole('dialog')).toContainText('Una pieza de doce metros.');
  await dani.getByRole('button', { name: 'Cerrar' }).click();
  await dani.getByRole('radio', { name: /Cancelado/ }).check();
  await dani.getByRole('radio', { name: 'Solo Beto Pintor (trabajador)' }).check();
  await dani.getByLabel('Explicación').fill('Las fotos muestran la pieza pintada.');
  await dani.getByRole('button', { name: 'Resolver reclamo' }).click();
  await expect(dani.getByRole('status')).toContainText('Reclamo resuelto.');

  await expect(beto.getByRole('button', { name: 'Calificar a Ana Empleadora' })).toBeVisible();
  await expect(ana.getByText(/decidió que no calificas/)).toBeVisible();
  await expect(ana.getByRole('button', { name: /Calificar/ })).toHaveCount(0);
  for (const page of [ana, beto]) {
    await expect(page.getByText('Ya no se puede escribir')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Mensajes' })).toContainText(
      'Las fotos muestran la pieza pintada.',
    );
  }
  await beto.getByRole('button', { name: 'Calificar a Ana Empleadora' }).click();
  await beto.locator('label', { has: beto.getByRole('radio', { name: '2 estrellas' }) }).click();
  await beto.getByRole('button', { name: 'Enviar calificación' }).click();
  await expect(beto.getByText('Ya calificaste a Ana Empleadora.')).toBeVisible();
  await dani.goto('/administracion/reclamos?ver=resueltos');
  await expect(dani.getByRole('article', { name: `Pintar ${codigo}` })).toBeVisible();
});
