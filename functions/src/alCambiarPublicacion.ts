import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { borrarFotosQuitadas } from './fotos.ts';

export const alCambiarTrabajo = onDocumentWritten('jobs/{id}', async ({ data, params }) => {
  const antes = data?.before.data();
  if (!antes) return;
  await borrarFotosQuitadas(
    `trabajos/${antes.clientId}/${params.id}`,
    antes.fotos,
    data?.after.data()?.fotos,
  );
});

export const alCambiarOficio = onDocumentWritten('services/{id}', async ({ data, params }) => {
  const antes = data?.before.data();
  if (!antes) return;
  await borrarFotosQuitadas(
    `oficios/${antes.workerId}/${params.id}`,
    antes.fotos,
    data?.after.data()?.fotos,
  );
});
