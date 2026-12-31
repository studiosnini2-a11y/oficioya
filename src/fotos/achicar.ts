const LADO_MAXIMO = 1600;
const CALIDAD = 0.8;

/** Lleva un código para que la pantalla muestre un mensaje claro. */
class ErrorDeFoto extends Error {
  readonly code = 'foto/ilegible';
}

/**
 * Achica la foto y la convierte a JPEG. Al redibujarla también se pierden los
 * datos ocultos del archivo, como el lugar donde se tomó.
 */
export async function achicarFoto(archivo: Blob): Promise<Blob> {
  const imagen = await createImageBitmap(archivo).catch((causa: unknown) => {
    throw new ErrorDeFoto('No se pudo leer la foto', { cause: causa });
  });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));

  const dibujo = lienzo.getContext('2d');
  if (!dibujo) throw new ErrorDeFoto('El navegador no puede procesar fotos');
  // JPEG no tiene transparencia: sin esto, el fondo quedaría negro.
  dibujo.fillStyle = '#ffffff';
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height);
  dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();

  return new Promise((resolver, rechazar) => {
    lienzo.toBlob(
      (resultado) =>
        resultado ? resolver(resultado) : rechazar(new ErrorDeFoto('No se pudo convertir la foto')),
      'image/jpeg',
      CALIDAD,
    );
  });
}
