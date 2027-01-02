import frente from './muestras/frente.jpg';
import reverso from './muestras/reverso.jpg';
import selfie from './muestras/selfie.jpg';
import { DOCUMENTOS, type Documento } from './tipos.ts';

/** Dibujos que reemplazan al carnet y la selfie en la demo de internet. */
export const MUESTRAS: Record<Documento, string> = { frente, reverso, selfie };

export async function descargarMuestras(): Promise<Record<Documento, Blob>> {
  const fotos = await Promise.all(
    DOCUMENTOS.map(async (documento) => {
      const respuesta = await fetch(MUESTRAS[documento]);
      if (!respuesta.ok) throw new Error(`No se pudo abrir la muestra: ${documento}`);
      return [documento, await respuesta.blob()] as const;
    }),
  );
  return Object.fromEntries(fotos) as Record<Documento, Blob>;
}
