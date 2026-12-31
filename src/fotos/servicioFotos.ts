import { collection, doc, type Firestore } from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage';

export interface ServicioFotos {
  /** Dirección para mostrar una foto. Falla si la persona no puede verla. */
  url(ruta: string): Promise<string>;
}

export interface AlmacenFotos extends ServicioFotos {
  /** Sube una foto y devuelve su ID, que es el nombre del archivo. */
  subir(carpeta: string, foto: Blob): Promise<string>;
  borrar(ruta: string): Promise<void>;
}

export function crearAlmacenFotos(storage: FirebaseStorage, db: Firestore): AlmacenFotos {
  // Sin esto, Firebase insiste varios minutos antes de avisar que falló.
  storage.maxUploadRetryTime = 30_000;
  storage.maxOperationRetryTime = 15_000;
  const direcciones = new Map<string, string>();

  return {
    async url(ruta) {
      const conocida = direcciones.get(ruta);
      if (conocida) return conocida;
      const direccion = await getDownloadURL(ref(storage, ruta));
      direcciones.set(ruta, direccion);
      return direccion;
    },

    async subir(carpeta, foto) {
      // Firestore genera IDs al azar aunque la página no use https, como al probar por wifi.
      const { id } = doc(collection(db, 'fotos'));
      await uploadBytes(ref(storage, `${carpeta}/${id}`), foto, {
        contentType: 'image/jpeg',
        cacheControl: 'private, max-age=86400',
      });
      return id;
    },

    borrar: (ruta) => deleteObject(ref(storage, ruta)),
  };
}
