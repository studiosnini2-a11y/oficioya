import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { sinScriptDeGoogle } from './sinGoogle.ts';

export const CLAVE = 'clave-ficticia-1';

export const titulo = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

export async function escribirAcceso(page: Page, correo: string, clave: string, boton: string) {
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByLabel('Contraseña').fill(clave);
  await page.getByRole('button', { name: boton }).click();
}

async function completarPerfil(
  page: Page,
  nombre: string,
  comuna: string,
  telefono: string,
) {
  await expect(titulo(page, 'Completa tu perfil')).toBeVisible();
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Comuna').selectOption(comuna);
  await page.getByLabel(/Teléfono/).fill(telefono);
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(titulo(page, '¿Qué quieres hacer hoy?')).toBeVisible();
}

/** Crea una cuenta ficticia nueva y devuelve su correo. */
export async function crearCuenta(page: Page, nombre: string, comuna: string) {
  const correo = `prueba-${randomUUID()}@example.com`;
  await sinScriptDeGoogle(page);
  await page.goto('/registro');
  await escribirAcceso(page, correo, CLAVE, 'Registrarme');
  await completarPerfil(page, nombre, comuna, '9 1111 1111');
  return correo;
}

/** Dibuja una foto de un solo color, del tamaño que saca un celular. */
export async function fotoFicticia(page: Page, color: string) {
  const datos = await page.evaluate((relleno) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = 4000;
    lienzo.height = 3000;
    const dibujo = lienzo.getContext('2d');
    if (!dibujo) throw new Error('Sin canvas');
    dibujo.fillStyle = relleno;
    dibujo.fillRect(0, 0, 4000, 3000);
    return lienzo.toDataURL('image/png').split(',')[1] ?? '';
  }, color);
  return { name: `${color}.png`, mimeType: 'image/png', buffer: Buffer.from(datos, 'base64') };
}
