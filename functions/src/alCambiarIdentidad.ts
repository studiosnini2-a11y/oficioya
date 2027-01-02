import { getStorage } from 'firebase-admin/storage';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { carpetaIdentidad } from './identidad.ts';

/**
 * Borra las fotos del carnet y la selfie apenas dejan de estar en revisión. Si
 * falla, Firebase lo intenta de nuevo: no pueden quedar guardadas por un error.
 */
export const alCambiarIdentidad = onDocumentWritten(
  { document: 'identity/{uid}', retry: true },
  async ({ data, params }) => {
    const antes = data?.before.data();
    const despues = data?.after.data();
    if (antes?.status !== 'PENDING') return;
    if (despues?.status === 'PENDING' && despues.envioId === antes.envioId) return;
    const prefix = `${carpetaIdentidad(params.uid, antes.envioId)}/`;
    await getStorage().bucket().deleteFiles({ prefix });
  },
);
