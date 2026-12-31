/**
 * Da permiso de administración a una cuenta de los emuladores.
 * Uso, con la app abierta en otra ventana: npm.cmd run administrador correo@example.com
 *
 * Apunta siempre a este computador y al proyecto ficticio: no puede tocar
 * cuentas reales. En un proyecto real, el permiso se da desde la consola de Firebase.
 */
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import emuladores from '../firebase.json' with { type: 'json' };

const { auth, firestore } = emuladores.emulators;
process.env.FIREBASE_AUTH_EMULATOR_HOST = `127.0.0.1:${auth.port}`;
process.env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${firestore.port}`;

/**
 * Los oficios guardados antes de que existiera la aprobación no tienen estado y
 * no se ven en ninguna lista. Aquí pasan a "En revisión".
 */
async function enviarARevision(db: Firestore) {
  const { docs } = await db.collection('services').get();
  const sinEstado = docs.filter((oficio) => !oficio.data().status);
  await Promise.all(sinEstado.map(({ ref }) => ref.update({ status: 'PENDING_REVIEW' })));
  if (sinEstado.length > 0) console.log(`Oficios antiguos enviados a revisión: ${sinEstado.length}`);
}

async function darPermiso(correo: string | undefined) {
  if (!correo) throw new Error('Falta el correo. Ejemplo: npm.cmd run administrador ana@example.com');
  initializeApp({ projectId: 'demo-oficioya' });
  const cuenta = await getAuth()
    .getUserByEmail(correo)
    .catch((error: { code?: string }) => {
      throw new Error(
        error.code === 'auth/user-not-found'
          ? `No hay una cuenta con el correo ${correo}. Créala primero en la app.`
          : 'No se pudo conectar. Abre antes la app en otra ventana con: npm.cmd run probar',
      );
    });
  const db = getFirestore();
  await enviarARevision(db);
  await db.doc(`admins/${cuenta.uid}`).set({ creadoEn: FieldValue.serverTimestamp() });
  console.log(`Listo: ${correo} ahora administra. En la app, abre Mi cuenta.`);
}

darPermiso(process.argv[2]).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
