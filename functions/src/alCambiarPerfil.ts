import { getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { borrarFotosQuitadas } from './fotos.ts';
import { actualizarCopias } from './lotes.ts';

/** El nombre y la foto se copian en publicaciones, chats, calificaciones e identidades; aquí se mantienen al día. */
export const alCambiarPerfil = onDocumentWritten('users/{uid}', async ({ data, params }) => {
  const antes = data?.before.data();
  const despues = data?.after.data();
  if (!antes || !despues) return;
  const cambioFoto = antes.foto !== despues.foto;
  const cambioNombre = antes.nombre !== despues.nombre;
  if (!cambioNombre && !cambioFoto) return;

  const { uid } = params;
  const db = getFirestore();
  const copiar = (coleccion: string, campo: string, cambios: (perfil: DocumentData) => object) =>
    actualizarCopias(
      db.doc(`users/${uid}`),
      db.collection(coleccion).where(campo, '==', uid),
      (transaccion, perfil, { ref }) => transaccion.update(ref, { ...cambios(perfil) }),
    );

  await Promise.all([
    copiar('services', 'workerId', ({ nombre, foto = null }) => ({ nombre, foto })),
    copiar('chats', 'clientId', ({ nombre, foto = null }) => ({
      clientNombre: nombre,
      clientFoto: foto,
    })),
    copiar('chats', 'workerId', ({ nombre, foto = null }) => ({
      workerNombre: nombre,
      workerFoto: foto,
    })),
    cambioNombre && copiar('jobs', 'clientId', ({ nombre }) => ({ nombre })),
    // Con la identidad aprobada, el nombre ya no cambia (firestore.rules).
    cambioNombre && copiar('identity', 'uid', ({ nombre }) => ({ nombre })),
    cambioNombre && copiar('reviews', 'autorId', ({ nombre }) => ({ autorNombre: nombre })),
  ]);
  if (cambioFoto) await borrarFotosQuitadas(`perfiles/${uid}`, antes.foto, despues.foto);
});
