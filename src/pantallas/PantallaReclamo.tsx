import { useState } from 'react';
import { useParams } from 'react-router';
import { EnlacePersona } from '../calificaciones/EnlacePersona.tsx';
import { Mensajes } from '../chats/Mensajes.tsx';
import type { Chat } from '../chats/tipos.ts';
import { useEscucha } from '../chats/useEscucha.ts';
import { VerPublicacion } from '../chats/VerPublicacion.tsx';
import { Aviso } from '../componentes/Aviso.tsx';
import { CampoTexto } from '../componentes/Campo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { mensajeDeError } from '../cuentas/errores.ts';
import { formatoFecha, formatoPesos } from '../publicaciones/formato.ts';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { ElegirOpcion } from '../reclamos/ElegirOpcion.tsx';
import { esquemaResolucion } from '../reclamos/esquemas.ts';
import { FormularioProblema } from '../reclamos/FormularioProblema.tsx';
import type { DatosResolucion, Reclamo } from '../reclamos/tipos.ts';
import { useServicios } from '../servicios/contexto.ts';

const RESULTADOS = [
  { valor: 'COMPLETED', texto: 'Realizado', detalle: 'Se hizo el trabajo. El chat sigue abierto.' },
  { valor: 'CANCELLED', texto: 'Cancelado', detalle: 'No se hizo como se acordó. El chat se cierra.' },
];

/** Un reclamo visto por la administración: lo acordado, el chat y la decisión. */
export function PantallaReclamo() {
  const { id = '' } = useParams();
  const { reclamos } = useServicios();
  const lectura = usePublicacion(id, reclamos.leer);
  return (
    <PaginaSimple volverA="/administracion/reclamos" etiquetaVolver="Reclamos">
      {lectura.tipo === 'lista' && lectura.valor ? (
        <Contenido reclamo={lectura.valor} />
      ) : (
        <>
          <h1 className="text-xl font-bold">Reclamo</h1>
          <div className="mt-4">
            {lectura.tipo === 'cargando' ? (
              <p className="text-suave">Cargando…</p>
            ) : (
              <Aviso tipo="error">
                {lectura.tipo === 'error' ? lectura.mensaje : 'No encontramos este reclamo.'}
              </Aviso>
            )}
          </div>
        </>
      )}
    </PaginaSimple>
  );
}

function Contenido({ reclamo }: { reclamo: Reclamo }) {
  const { reclamos } = useServicios();
  const { estado: sesion } = useSesion();
  const [recienResuelto, setRecienResuelto] = useState<DatosResolucion | null>(null);
  const uid = sesion.tipo === 'activa' ? sesion.usuario.uid : '';
  const { clientId, workerId, acuerdo } = reclamo;
  const nombreDe = (persona: string) =>
    persona === clientId ? reclamo.clientNombre : reclamo.workerNombre;
  const CALIFICAN = {
    ambos: 'Ambos',
    empleador: `Solo ${reclamo.clientNombre} (empleador)`,
    trabajador: `Solo ${reclamo.workerNombre} (trabajador)`,
    ninguno: 'Ninguno',
  };
  const resolucion = recienResuelto ?? reclamo.resolucion;
  const esParte = uid === clientId || uid === workerId;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold wrap-anywhere">{reclamo.titulo}</h1>
        <p className="text-suave">
          {formatoPesos(acuerdo.monto)} · {formatoFecha(acuerdo.fecha)}
        </p>
      </div>
      {recienResuelto && <Aviso tipo="exito">Reclamo resuelto. Avisamos a las dos personas.</Aviso>}
      <section
        aria-label="Datos del reclamo"
        className="flex flex-col gap-2 rounded-xl border border-borde bg-white p-4 wrap-anywhere"
      >
        <p>
          Empleador: <EnlacePersona uid={clientId}>{reclamo.clientNombre}</EnlacePersona>
        </p>
        <p>
          Trabajador: <EnlacePersona uid={workerId}>{reclamo.workerNombre}</EnlacePersona>
        </p>
        <p className="font-semibold text-error">
          {nombreDe(reclamo.abiertoPor)} reclama: {reclamo.motivo}
        </p>
        <p className="whitespace-pre-line">{reclamo.detalle}</p>
        {reclamo.realizadoPor.map((persona) => (
          <p key={persona} className="text-sm text-suave">
            {nombreDe(persona)} lo había marcado como realizado.
          </p>
        ))}
        {reclamo.canceladoPor && (
          <p className="text-sm text-suave">
            {nombreDe(reclamo.canceladoPor)} lo había cancelado antes del reclamo.
          </p>
        )}
      </section>
      {resolucion ? (
        <section aria-label="Decisión" className="rounded-xl bg-exito-claro p-4 wrap-anywhere">
          <h2 className="font-semibold text-exito">
            Quedó {resolucion.resultado === 'COMPLETED' ? 'realizado' : 'cancelado'}
          </h2>
          <p className="whitespace-pre-line">{resolucion.explicacion}</p>
          {resolucion.califican && <p>Pueden calificar: {CALIFICAN[resolucion.califican]}</p>}
        </section>
      ) : (
        <>
          <VerPublicacion trabajoId={reclamo.id} titulo={reclamo.titulo} />
          <ChatEnRevision chatId={reclamo.chatId} uid={uid} />
          {esParte ? (
            <Aviso tipo="error">
              Participas en este trabajo, así que otra persona de la administración debe resolverlo.
            </Aviso>
          ) : (
            <section aria-label="Resolver" className="rounded-xl border border-borde bg-white p-4">
              <FormularioProblema
                esquema={esquemaResolucion}
                textoEnviar="Resolver reclamo"
                enviar={async (datos) => {
                  await reclamos.resolver(reclamo.id, datos);
                  setRecienResuelto(datos);
                }}
                alTerminar={() => {}}
              >
                {(errores) => (
                  <>
                    <ElegirOpcion
                      nombre="resultado"
                      pregunta="¿Cómo queda el trabajo?"
                      opciones={RESULTADOS}
                      error={errores.resultado}
                    />
                    <ElegirOpcion
                      nombre="califican"
                      pregunta="¿Quién puede calificar?"
                      opciones={Object.entries(CALIFICAN).map(([valor, texto]) => ({ valor, texto }))}
                      error={errores.califican}
                    />
                    <CampoTexto
                      nombre="explicacion"
                      etiqueta="Explicación"
                      ayuda="La leerán las dos personas en su chat. No se puede cambiar después."
                      error={errores.explicacion}
                    />
                  </>
                )}
              </FormularioProblema>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function ChatEnRevision({ chatId, uid }: { chatId: string; uid: string }) {
  const { chats } = useServicios();
  const { estado } = useEscucha<Chat>(chatId, 1, (oyente) => chats.escucharChat(chatId, oyente));
  return (
    <section aria-label="Chat de las partes">
      <h2 className="text-lg font-bold">Chat</h2>
      {estado.tipo === 'cargando' && <p className="mt-2 text-suave">Cargando…</p>}
      {estado.tipo === 'error' && <Aviso tipo="error">{mensajeDeError(estado.error)}</Aviso>}
      {estado.tipo === 'lista' && (
        <div className="flex h-[60dvh] flex-col">
          <Mensajes chat={estado.datos} uid={uid} soloMirar />
        </div>
      )}
    </section>
  );
}
