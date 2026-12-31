import { BotonRetirar } from '../chats/BotonRetirar.tsx';
import { ListaMisChats } from '../chats/ListaMisChats.tsx';
import { motivoCierre } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PideCuenta } from '../componentes/PideCuenta.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { avanceDe, type Avance } from '../ofertas/avance.ts';
import { formatoFecha, formatoPesos } from '../publicaciones/formato.ts';

const ETIQUETA: Record<Avance, string> = {
  enRevision: 'Publicación en revisión',
  sinOferta: 'Postulado',
  ofertaEnviada: 'Oferta por responder',
  ofertaRechazada: 'Oferta rechazada',
  enCurso: 'En curso',
  enReclamo: 'Con reclamo',
  realizado: 'Realizado',
};

/** Los trabajos a los que postuló la persona o para los que la contactaron. */
export function PantallaPostulaciones() {
  const { estado } = useSesion();
  return (
    <>
      <h1 className="text-xl font-bold">Mis trabajos</h1>
      {estado.tipo === 'activa' ? (
        <ListaMisChats
          uid={estado.usuario.uid}
          rol="trabajador"
          vacio={{
            titulo: 'Aún no postulas a trabajos',
            detalle: 'Busca uno en Ofertas y postula para verlo aquí.',
          }}
        >
          {(chats) => (
            <ul className="mt-4 grid items-start gap-3 md:grid-cols-2">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <Postulacion chat={chat} />
                </li>
              ))}
            </ul>
          )}
        </ListaMisChats>
      ) : (
        <PideCuenta para="ver tus postulaciones" />
      )}
    </>
  );
}

function Postulacion({ chat }: { chat: Chat }) {
  const cierre = motivoCierre(chat);
  return (
    <article
      aria-label={chat.titulo}
      className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-4"
    >
      <span
        className={`self-start rounded-md px-2 py-0.5 text-sm font-medium ${
          cierre ? 'bg-panel text-suave' : 'bg-exito-claro text-exito'
        }`}
      >
        {cierre ?? ETIQUETA[avanceDe(chat)]}
      </span>
      <div>
        <h2 className="text-lg font-semibold wrap-anywhere">{chat.titulo}</h2>
        <p className="text-suave wrap-anywhere">Empleador: {chat.clientNombre}</p>
        {!cierre && chat.oferta && (
          <p>
            <span className="font-semibold">{formatoPesos(chat.oferta.monto)}</span> ·{' '}
            {formatoFecha(chat.oferta.fecha)}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <EnlaceBoton
          variante="secundario"
          to={`/chats/${chat.id}`}
          aria-label={`Abrir chat de ${chat.titulo}`}
        >
          Abrir chat
        </EnlaceBoton>
        {chat.postulacion === 'APPLIED' && !cierre && <BotonRetirar chat={chat} />}
      </div>
    </article>
  );
}
