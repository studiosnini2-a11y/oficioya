/**
 * Llena la app con personas, trabajos, chats y calificaciones inventadas.
 * En el computador, con `npm.cmd run probar` abierto: npm.cmd run demo
 * En el proyecto de la demo: npm.cmd run demo internet
 *
 * Usa los mismos servicios que la app, así que también comprueba que todo
 * funcione. Se puede repetir: sigue donde quedó y no duplica nada.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { codigoDeError } from '../../src/cuentas/errores.ts';
import { CONSENTIMIENTO } from '../../src/identidad/consentimiento.ts';
import { DOCUMENTOS } from '../../src/identidad/tipos.ts';
import { desconectar, elegirEntorno, entrar, leerClave, type Sesion } from './conexion.ts';
import {
  correoDe,
  OFICIOS,
  PERSONAS,
  TRABAJOS,
  type Clave,
  type ConversacionDemo,
  type OficioDemo,
  type PersonaDemo,
  type TrabajoDemo,
} from './datos.ts';

const CLAVES = Object.keys(PERSONAS) as Clave[];
type Sesiones = Record<Clave, Sesion>;

const leerDibujo = (nombre: string) =>
  new Blob([readFileSync(new URL(`./fotos/${nombre}.jpg`, import.meta.url))], { type: 'image/jpeg' });
const enDias = (dias: number) => new Date(Date.now() + dias * 86_400_000);

async function verificar(persona: PersonaDemo, sesion: Sesion, admin: Sesion) {
  const perfil = await sesion.cuentas.leerPerfil(sesion.uid);
  if (!persona.rut || perfil?.verificada) return;
  let envio = await sesion.identidad.leer(sesion.uid);
  if (envio?.status !== 'PENDING') {
    const fotos = DOCUMENTOS.map((documento) => {
      const ruta = new URL(`../../src/identidad/muestras/${documento}.jpg`, import.meta.url);
      return [documento, readFileSync(ruta).toString('base64')];
    });
    await sesion.enviarIdentidad({
      envioId: sesion.identidad.nuevoId(),
      rut: persona.rut,
      consentimiento: CONSENTIMIENTO.version,
      fotos: Object.fromEntries(fotos),
    });
    envio = await sesion.identidad.leer(sesion.uid);
  }
  if (!envio) throw new Error(`No se guardó la identidad de ${persona.nombre}.`);
  if (persona.aprobada !== false) await admin.identidad.revisar(envio, { decision: 'aprobar' });
}

async function publicarOficio(oficio: OficioDemo, { publicaciones, uid }: Sesion, admin: Sesion) {
  const { id, datos, foto, aprobada = true } = oficio;
  if (!(await publicaciones.leerOficio(id))) {
    await publicaciones.guardarOficio(uid, id, datos, [leerDibujo(foto)]);
  }
  const guardado = await publicaciones.leerOficio(id);
  if (aprobada && guardado?.status === 'PENDING_REVIEW') {
    await admin.publicaciones.revisar('oficio', id, {
      decision: 'aprobar',
      leida: guardado.actualizadoEn,
    });
  }
}

/** Si el trabajo ya avanzó, lo vuelve a intentar desde donde quedó. */
async function conversar(
  { id }: TrabajoDemo,
  numero: number,
  conversacion: ConversacionDemo,
  empleador: Sesion,
  trabajador: Sesion,
) {
  const { mensajes, oferta, aceptada, reclamo, calificaciones } = conversacion;
  const chatId = await trabajador.chats.postular(id);
  for (const [i, { de, texto }] of mensajes.entries()) {
    const autor = de === 'empleador' ? empleador : trabajador;
    const idMensaje = `demoMensaje${id.slice(-2)}${numero}${String(i).padStart(6, '0')}`;
    await autor.chats.marcarLeido(chatId, autor.uid);
    await autor.chats.enviar(await autor.leerChat(chatId), autor.uid, {
      id: idMensaje,
      texto,
      foto: null,
    });
  }
  if (!oferta) return;
  let chat = await empleador.leerChat(chatId);
  if (!chat.oferta) {
    await empleador.ofertas.enviar(id, trabajador.uid, {
      monto: oferta.monto,
      fecha: enDias(oferta.enDias),
    });
    chat = await empleador.leerChat(chatId);
  }
  if (!aceptada) return;
  if (chat.oferta?.estado === 'SENT') {
    await trabajador.ofertas.responder(id, chat.oferta.id, true);
  }
  if (reclamo && !chat.conReclamo) await empleador.reclamos.abrir(id, reclamo);
  if (!calificaciones) return;
  await trabajador.ofertas.marcarRealizado(id);
  await empleador.ofertas.marcarRealizado(id);
  await empleador.calificaciones.calificar(id, calificaciones.alTrabajador);
  await trabajador.calificaciones.calificar(id, calificaciones.alEmpleador);
}

async function publicarTrabajo(trabajo: TrabajoDemo, sesiones: Sesiones) {
  const { id, autor, datos, foto, aprobada = true, conversaciones = [] } = trabajo;
  const empleador = sesiones[autor];
  const { publicaciones } = empleador;
  if (!(await publicaciones.leerTrabajo(id))) {
    await publicaciones.guardarTrabajo(empleador.uid, id, { ...datos, fecha: null }, [
      leerDibujo(foto),
    ]);
  }
  const guardado = await publicaciones.leerTrabajo(id);
  if (aprobada && guardado?.status === 'PENDING_REVIEW') {
    await sesiones.administracion.publicaciones.revisar('trabajo', id, {
      decision: 'aprobar',
      leida: guardado.actualizadoEn,
    });
  }
  for (const [numero, conversacion] of conversaciones.entries()) {
    await conversar(trabajo, numero, conversacion, empleador, sesiones[conversacion.trabajador]);
  }
}

/** false si falta que una persona le dé el permiso en la consola de Firebase. */
async function prepararAdministracion(admin: Sesion, esLocal: boolean): Promise<boolean> {
  if (await admin.reclamos.esAdministracion(admin.uid)) return true;
  if (esLocal) {
    execFileSync(process.execPath, ['scripts/administrador.ts', correoDe('administracion')]);
    return true;
  }
  console.log(`
Falta un paso tuyo, una sola vez: darle permiso a la cuenta que administra la demo.
1. En la consola de Firebase, abre Firestore.
2. Crea un documento en la colección "admins" (créala si no existe).
3. En "ID del documento" pega esto:

   ${admin.uid}

4. Guarda sin agregar campos (si pide uno, escribe "nota" y "demo") y repite este comando.
`);
  return false;
}

async function llenar(destino: string | undefined) {
  const entorno = elegirEntorno(destino);
  const clave = leerClave();
  const entradas = await Promise.all(
    CLAVES.map(async (quien) => [quien, await entrar(entorno, quien, clave)] as const),
  );
  const sesiones = Object.fromEntries(entradas) as Sesiones;
  const admin = sesiones.administracion;
  console.log(`Cuentas listas: ${CLAVES.length}`);
  if (!(await prepararAdministracion(admin, entorno.nombre === 'local'))) return;

  // De a uno: se puede leer en qué paso falla y no se exige de más al servidor.
  for (const quien of CLAVES) await verificar(PERSONAS[quien], sesiones[quien], admin);
  console.log('Identidades listas');
  for (const oficio of OFICIOS) await publicarOficio(oficio, sesiones[oficio.autor], admin);
  console.log(`Oficios listos: ${OFICIOS.length}`);
  for (const trabajo of TRABAJOS) {
    await publicarTrabajo(trabajo, sesiones);
    console.log(`Trabajo listo: ${trabajo.datos.titulo}`);
  }
  console.log(`
Listo. Para mostrar la demo, entra con cualquiera de estas cuentas:
  Empleadora:     ${correoDe('rosa')}
  Trabajador:     ${correoDe('hugo')}
  Administración: ${correoDe('administracion')}
  Contraseña de todas: ${clave}
No publiques esta contraseña: con la de administración se aprueba y se da de baja.`);
}

function explicar(error: unknown): string {
  const codigo = codigoDeError(error);
  if (codigo === 'auth/invalid-credential') {
    return 'Las cuentas de la demo ya existen con otra contraseña. Recupera el archivo .env.demo con que se crearon.';
  }
  if (codigo === 'auth/network-request-failed') {
    return 'No se pudo conectar. Sin "internet", deja abierto npm.cmd run probar en otra ventana.';
  }
  return error instanceof Error ? `${codigo} ${error.message}`.trim() : String(error);
}

try {
  await llenar(process.argv[2]);
} catch (error) {
  console.error(`No se completó: ${explicar(error)}`);
  process.exitCode = 1;
} finally {
  await desconectar();
}
