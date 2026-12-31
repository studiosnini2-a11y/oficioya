import type { Page } from '@playwright/test';

/**
 * En celulares, Firebase Auth carga un script de Google antes de avisar si hay
 * sesión. Este reemplazo responde "no disponible" de inmediato: las pruebas no
 * dependen de internet y comprueban que la app parte igual.
 * El ingreso con Google se prueba a mano, con una cuenta real.
 */
export async function sinScriptDeGoogle(page: Page) {
  await page.route('https://apis.google.com/**', (peticion) => {
    const aviso = new URL(peticion.request().url()).searchParams.get('onload') ?? '';
    return peticion.fulfill({
      contentType: 'text/javascript',
      body: `window.gapi = {}; window[${JSON.stringify(aviso)}]?.();`,
    });
  });
}
