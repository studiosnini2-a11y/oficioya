import { getFirestore, type Query } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { borrarFotosQuitadas } from './fotos.ts';

const POR_LOTE = 400;

/** Actualiza en una transacción, para no pisar un cambio de perfil más nuevo. */
async function copiarPerfil(uid: string, consulta: Query, conFoto: boolean) {
  const db = getFirestore();
  let ultimo: FirebaseFirestore.QueryDocumentSnapshot | undefined;
  do {
    const pagina = consulta.orderBy('__name__').limit(POR_LOTE);
    ultimo = await db.runTransaction(async (transaccion) => {
      const perfil = (await transaccion.get(db.doc(`users/${uid}`))).data();
      if (!perfil) return undefined;
      const { docs } = await transaccion.get(ultimo ? pagina.startAfter(ultimo) : pagina);
      for (const { ref } of docs) {
        transaccion.update(ref, {
          nombre: perfil.nombre,
          ...(conFoto && { foto: perfil.foto ?? null }),
        });
      }
      return docs.length === POR_LOTE ? docs.at(-1) : undefined;
    });
  } while (ultimo);
}

/** El nombre y la foto se copian en las publicaciones; aquí se mantienen al día. */
export const alCambiarPerfil = onDocumentWritten('users/{uid}', async ({ data, params }) => {
  const antes = data?.before.data();
  const despues = data?.after.data();
  if (!antes || !despues) return;
  const cambioFoto = antes.foto !== despues.foto;
  const cambioNombre = antes.nombre !== despues.nombre;
  const { uid } = params;
  const db = getFirestore();

  if (cambioNombre || cambioFoto) {
    await copiarPerfil(uid, db.collection('services').where('workerId', '==', uid), true);
  }
  if (cambioNombre) {
    await copiarPerfil(uid, db.collection('jobs').where('clientId', '==', uid), false);
  }
  if (cambioFoto) await borrarFotosQuitadas(`perfiles/${uid}`, antes.foto, despues.foto);
});
