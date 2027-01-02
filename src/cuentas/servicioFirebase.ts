import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { z } from 'zod';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import { carpetaPerfil } from '../fotos/rutas.ts';
import type { AlmacenFotos } from '../fotos/servicioFotos.ts';
import { codigoDeError } from './errores.ts';
import type { ServicioCuentas } from './tipos.ts';

const documentoPublico = z.object({
  nombre: z.string(),
  comuna: z.string(),
  foto: z.string().nullable().default(null),
  verified: z.boolean().default(false),
});
const documentoPrivado = z.object({ telefono: z.string().nullable() });

export function crearServicioCuentas(
  { auth, db }: Pick<ServiciosFirebase, 'auth' | 'db'>,
  almacen: AlmacenFotos,
): ServicioCuentas {
  const refPublica = (uid: string) => doc(db, 'users', uid);
  const refPrivada = (uid: string) => doc(db, 'private', uid);

  return {
    observarUsuario: (alCambiar) =>
      onAuthStateChanged(auth, (usuario) =>
        alCambiar(
          usuario && {
            uid: usuario.uid,
            correo: usuario.email,
            nombreSugerido: usuario.displayName,
          },
        ),
      ),

    async registrar(correo, clave) {
      await createUserWithEmailAndPassword(auth, correo, clave);
    },

    async ingresar(correo, clave) {
      await signInWithEmailAndPassword(auth, correo, clave);
    },

    // Ventana emergente y no redirección: Safari y otros navegadores bloquean
    // la redirección cuando la app no vive en el dominio de Firebase.
    async ingresarConGoogle() {
      const proveedor = new GoogleAuthProvider();
      proveedor.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, proveedor);
    },

    async enviarRecuperacion(correo) {
      try {
        await sendPasswordResetEmail(auth, correo);
      } catch (error) {
        // No revelamos si un correo tiene cuenta.
        if (codigoDeError(error) !== 'auth/user-not-found') throw error;
      }
    },

    cerrarSesion: () => signOut(auth),

    async leerPerfil(uid) {
      const [publico, privado] = await Promise.all([
        getDocFromServer(refPublica(uid)),
        getDocFromServer(refPrivada(uid)),
      ]);
      if (!publico.exists()) return null;
      const { verified, ...datos } = documentoPublico.parse(publico.data());
      return {
        ...datos,
        verificada: verified,
        telefono: privado.exists() ? documentoPrivado.parse(privado.data()).telefono : null,
      };
    },

    // Si falla, se conserva lo último que se supo: las reglas y el servidor deciden.
    observarVerificacion: (uid, alCambiar) =>
      onSnapshot(
        refPublica(uid),
        (documento) => {
          if (documento.exists() && !documento.metadata.fromCache) {
            alCambiar(documento.get('verified') === true);
          }
        },
        (error) => console.error(error),
      ),

    // Una transacción guarda ambos documentos o ninguno, y sin internet falla
    // en vez de quedar esperando.
    async guardarPerfil(uid, { nombre, comuna, telefono }) {
      await runTransaction(db, async (transaccion) => {
        const publico = await transaccion.get(refPublica(uid));
        const actualizadoEn = serverTimestamp();
        if (publico.exists()) {
          transaccion.update(refPublica(uid), { nombre, comuna, actualizadoEn });
        } else {
          transaccion.set(refPublica(uid), {
            nombre,
            comuna,
            creadoEn: serverTimestamp(),
            actualizadoEn,
          });
        }
        transaccion.set(refPrivada(uid), { telefono, actualizadoEn }, { merge: true });
      });
    },

    // La foto anterior la borra el servidor (functions/src/alCambiarPerfil.ts).
    async guardarFoto(uid, archivo) {
      const foto = archivo && (await almacen.subir(carpetaPerfil(uid), archivo));
      await runTransaction(db, async (transaccion) => {
        transaccion.update(refPublica(uid), { foto, actualizadoEn: serverTimestamp() });
      });
      return foto;
    },
  };
}
