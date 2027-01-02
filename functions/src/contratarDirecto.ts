import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { guardarAviso, refChat } from './chats.ts';
import { exigirIdentidad, exigirOtraIdentidad } from './identidad.ts';
import { camposOferta, crearOferta, leerFecha, textoOferta } from './ofertas.ts';
import { idFirestore, leerDatos } from './peticion.ts';

const texto = (minimo: number, maximo: number) => z.string().trim().min(minimo).max(maximo);

/** Los límites y las comunas se repiten en src/ y en firestore.rules. */
const esquema = z.object({
  trabajoId: idFirestore,
  oficioId: idFirestore,
  titulo: texto(5, 80),
  descripcion: texto(10, 1000),
  comuna: z.enum([
    'La Reina',
    'Las Condes',
    'Macul',
    'Ñuñoa',
    'Peñalolén',
    'Providencia',
    'Santiago Centro',
    'Vitacura',
  ]),
  fotos: z.array(idFirestore).max(3),
  ...camposOferta,
});

/**
 * Crea un trabajo que solo ven sus dos partes, con su chat y una oferta por
 * responder. A quién se contrata y en qué oficio sale del oficio publicado.
 */
export const contratarDirecto = onCall(async (peticion) => {
  const { uid, trabajoId, oficioId, ...datos } = leerDatos(peticion, esquema);
  const fecha = leerFecha(datos.fecha);
  const { titulo, descripcion, comuna, monto, fotos } = datos;
  const db = getFirestore();
  const refTrabajo = db.doc(`jobs/${trabajoId}`);

  const chatId = await db.runTransaction(async (transaccion) => {
    const [docTrabajo, docOficio, docPerfil] = await transaccion.getAll(
      refTrabajo,
      db.doc(`services/${oficioId}`),
      db.doc(`users/${uid}`),
    );
    const anterior = docTrabajo?.data();
    const oficio = docOficio?.data();
    const empleador = docPerfil?.data();
    if (anterior) {
      // Repetir la petición no es un error: se abre el chat ya creado.
      if (anterior.clientId === uid && anterior.oficioId === oficioId) {
        return refChat(trabajoId, anterior.workerId).id;
      }
      throw new HttpsError('failed-precondition', 'No se pudo enviar. Vuelve a empezar.');
    }
    if (oficio?.status !== 'OPEN') {
      throw new HttpsError('failed-precondition', 'Este oficio ya no está publicado.');
    }
    const workerId: string = oficio.workerId;
    if (workerId === uid) {
      throw new HttpsError('failed-precondition', 'No puedes contratarte a ti.');
    }
    if (!empleador) {
      throw new HttpsError('failed-precondition', 'Completa tu perfil antes de contratar.');
    }
    exigirIdentidad(empleador, 'contratar');
    exigirOtraIdentidad((await transaccion.get(db.doc(`users/${workerId}`))).data());

    const ahora = FieldValue.serverTimestamp();
    const chat = refChat(trabajoId, workerId);
    const aviso = guardarAviso(transaccion, chat, {
      autorId: uid,
      paraId: workerId,
      texto: textoOferta(monto, fecha),
      sinLeer: 0,
    });
    transaccion.create(refTrabajo, {
      clientId: uid,
      workerId,
      oficioId,
      nombre: empleador.nombre,
      titulo,
      descripcion,
      categoria: oficio.categoria,
      comuna,
      monto,
      fecha,
      fotos,
      status: 'DIRECT_OFFER',
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
    transaccion.create(chat, {
      jobId: trabajoId,
      clientId: uid,
      clientNombre: empleador.nombre,
      clientFoto: empleador.foto ?? null,
      workerId,
      workerNombre: oficio.nombre,
      workerFoto: oficio.foto ?? null,
      participantes: [uid, workerId],
      titulo,
      trabajoEstado: 'DIRECT_OFFER',
      postulacion: 'INVITED',
      oferta: crearOferta(monto, fecha),
      ...aviso,
      noLeidos: { [uid]: 0, ...aviso.noLeidos },
      creadoEn: ahora,
    });
    return chat.id;
  });
  return { chatId };
});
