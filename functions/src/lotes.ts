import {
  getFirestore,
  type DocumentData,
  type DocumentReference,
  type Query,
  type QueryDocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore';

const POR_LOTE = 200;

/**
 * Lleva los datos de un documento a sus copias. Lee el original dentro de cada
 * transacción, para no pisar un cambio más nuevo.
 */
export async function actualizarCopias(
  original: DocumentReference,
  copias: Query,
  actualizar: (transaccion: Transaction, datos: DocumentData, copia: QueryDocumentSnapshot) => void,
) {
  const pagina = copias.orderBy('__name__').limit(POR_LOTE);
  let ultimo: QueryDocumentSnapshot | undefined;
  do {
    ultimo = await getFirestore().runTransaction(async (transaccion) => {
      const datos = (await transaccion.get(original)).data();
      if (!datos) return undefined;
      const { docs } = await transaccion.get(ultimo ? pagina.startAfter(ultimo) : pagina);
      for (const copia of docs) actualizar(transaccion, datos, copia);
      return docs.length === POR_LOTE ? docs.at(-1) : undefined;
    });
  } while (ultimo);
}
