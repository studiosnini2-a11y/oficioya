import { getStorage } from 'firebase-admin/storage';

const ID_FOTO = /^[A-Za-z0-9]{20}$/;

function idsDeFotos(valor: unknown): string[] {
  const lista = Array.isArray(valor) ? valor : [valor];
  return lista.filter((id): id is string => typeof id === 'string' && ID_FOTO.test(id));
}

/** Borra de una carpeta las fotos que estaban en el documento y ya no están. */
export async function borrarFotosQuitadas(carpeta: string, antes: unknown, despues: unknown) {
  const vigentes = new Set(idsDeFotos(despues));
  const quitadas = idsDeFotos(antes).filter((id) => !vigentes.has(id));
  const bucket = getStorage().bucket();
  await Promise.all(
    quitadas.map((id) => bucket.file(`${carpeta}/${id}`).delete({ ignoreNotFound: true })),
  );
}
