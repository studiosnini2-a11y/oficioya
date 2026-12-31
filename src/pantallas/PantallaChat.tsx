import { useParams } from 'react-router';
import { Calificar } from '../calificaciones/Calificar.tsx';
import { EnlacePersona } from '../calificaciones/EnlacePersona.tsx';
import { BotonRetirar } from '../chats/BotonRetirar.tsx';
import { Mensajes } from '../chats/Mensajes.tsx';
import { motivoCierre, NOMBRE_ROL, otraPersona, rolEn } from '../chats/partes.ts';
import { Redactor } from '../chats/Redactor.tsx';
import type { Chat } from '../chats/tipos.ts';
import { useEscucha } from '../chats/useEscucha.ts';
import { VerPublicacion } from '../chats/VerPublicacion.tsx';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Encabezado } from '../componentes/Encabezado.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { codigoDeError, mensajeDeError } from '../cuentas/errores.ts';
import { Avatar } from '../fotos/Avatar.tsx';
import { PanelAvance } from '../ofertas/PanelAvance.tsx';
import { estaEnRevision } from '../publicaciones/estados.ts';
import { BotonProblema } from '../reclamos/BotonProblema.tsx';
import { useServicios } from '../servicios/contexto.ts';

export function PantallaChat() {
  const { id = '' } = useParams();
  const { chats } = useServicios();
  const { estado: sesion } = useSesion();
  const { estado, reintentar } = useEscucha<Chat>(id, 1, (oyente) =>
    chats.escucharChat(id, oyente),
  );
  if (sesion.tipo !== 'activa') return null;
  if (estado.tipo === 'lista') {
    return <Conversacion key={id} chat={estado.datos} uid={sesion.usuario.uid} />;
  }
  return (
    <PaginaSimple volverA="/" etiquetaVolver="Inicio">
      <h1 className="text-xl font-bold">Chat</h1>
      {estado.tipo === 'cargando' ? (
        <p className="mt-4 text-suave">Cargando…</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <Aviso tipo="error">
            {/* Misma respuesta si no existe o es de otras personas. */}
            {codigoDeError(estado.error) === 'permission-denied'
              ? 'No encontramos este chat.'
              : mensajeDeError(estado.error)}
          </Aviso>
          <Boton variante="secundario" onClick={reintentar}>
            Reintentar
          </Boton>
        </div>
      )}
    </PaginaSimple>
  );
}

function Conversacion({ chat, uid }: { chat: Chat; uid: string }) {
  const persona = otraPersona(chat, uid);
  const soyTrabajador = rolEn(chat, uid) === 'trabajador';
  const cierre = motivoCierre(chat);
  // La otra persona canceló un trabajo ya aceptado.
  const puedeReclamar =
    chat.trabajoEstado === 'CANCELLED' &&
    chat.canceladoPor === persona.uid &&
    !chat.conReclamo;
  const lista = soyTrabajador ? '/trabajar/chats' : '/contratar/chats';
  return (
    <Pagina fija>
      <Encabezado volver={{ a: lista, etiqueta: 'Chats' }} mostrarPerfil={false} />
      <main className="flex min-h-0 flex-1 flex-col pt-3">
        <section
          aria-label="Datos del chat"
          className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-3"
        >
          <div className="flex items-center gap-3">
            <Avatar
              uid={persona.uid}
              nombre={persona.nombre}
              foto={persona.foto}
              className="size-11 bg-marca text-sm text-white"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold">
                <EnlacePersona uid={persona.uid}>{persona.nombre}</EnlacePersona>
              </h1>
              <p className="truncate text-sm text-suave">
                {NOMBRE_ROL[persona.rol]} · {chat.titulo}
              </p>
            </div>
          </div>
          {!cierre && (
            <div className="flex gap-2">
              {/* Mientras se revisa, solo la ve quien la publicó. */}
              {!(soyTrabajador && estaEnRevision(chat.trabajoEstado)) && (
                <VerPublicacion trabajoId={chat.jobId} titulo={chat.titulo} />
              )}
              {soyTrabajador && chat.postulacion === 'APPLIED' && <BotonRetirar chat={chat} />}
            </div>
          )}
          {!cierre && <PanelAvance chat={chat} uid={uid} />}
          {/* Un trabajo cancelado se califica solo si lo decidió la administración. */}
          {chat.trabajoEstado === 'CANCELLED' && chat.puedenCalificar && (
            <Calificar chat={chat} uid={uid} />
          )}
          {puedeReclamar && (
            <BotonProblema
              chat={chat}
              uid={uid}
              texto="No estoy de acuerdo: abrir reclamo"
              puedeCancelar={false}
            />
          )}
        </section>
        <Mensajes chat={chat} uid={uid} />
        {cierre ? (
          <p className="mt-3 rounded-lg border border-borde bg-white px-3 py-3 text-center text-suave">
            {cierre}. Ya no se puede escribir en este chat.
          </p>
        ) : (
          <Redactor chat={chat} uid={uid} />
        )}
      </main>
    </Pagina>
  );
}
