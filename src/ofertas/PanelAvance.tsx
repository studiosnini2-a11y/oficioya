import type { ReactNode } from 'react';
import { BotonCalificar } from '../calificaciones/BotonCalificar.tsx';
import { otraPersona, rolEn } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { formatoFecha, formatoPesos } from '../publicaciones/formato.ts';
import { BotonProblema } from '../reclamos/BotonProblema.tsx';
import { avanceDe } from './avance.ts';
import { BotonOferta } from './BotonOferta.tsx';
import { BotonRealizado } from './BotonRealizado.tsx';
import { ResponderOferta } from './ResponderOferta.tsx';
import type { Oferta } from './tipos.ts';

/** En qué va el trabajo y qué puede hacer esta persona, según su rol. */
export function PanelAvance({ chat, uid }: { chat: Chat; uid: string }) {
  const { oferta } = chat;
  const soyEmpleador = rolEn(chat, uid) === 'empleador';
  const { nombre } = otraPersona(chat, uid);
  const avance = avanceDe(chat);

  if (avance === 'enRevision') {
    const rechazada = chat.trabajoEstado === 'REJECTED';
    return (
      <Marco titulo={rechazada ? 'Publicación rechazada' : 'Publicación en revisión'} oferta={oferta}>
        <p className="text-sm text-suave">
          Pueden seguir conversando.{' '}
          {rechazada && soyEmpleador
            ? 'Para ofertar, corrige la publicación en Mis trabajos y espera su aprobación.'
            : 'Las ofertas se pueden enviar y aceptar cuando la publicación esté aprobada.'}
        </p>
      </Marco>
    );
  }
  if (avance === 'sinOferta' || !oferta) {
    return soyEmpleador ? <BotonOferta chat={chat} texto="Enviar oferta" /> : null;
  }
  if (avance === 'ofertaRechazada') {
    return (
      <Marco titulo={soyEmpleador ? `${nombre} rechazó tu oferta` : 'Rechazaste la oferta'} oferta={oferta}>
        {soyEmpleador && <BotonOferta chat={chat} texto="Enviar otra oferta" />}
      </Marco>
    );
  }
  if (avance === 'ofertaEnviada') {
    return soyEmpleador ? (
      <Marco titulo={`Oferta enviada. Falta que ${nombre} responda`} oferta={oferta}>
        <BotonOferta chat={chat} texto="Cambiar oferta" variante="secundario" />
      </Marco>
    ) : (
      <Marco titulo={`${nombre} te envió una oferta`} oferta={oferta}>
        <ResponderOferta chat={chat} oferta={oferta} />
      </Marco>
    );
  }
  if (avance === 'realizado') {
    return (
      <Marco titulo="Trabajo realizado" oferta={oferta}>
        {chat.calificadoPor.includes(uid) ? (
          <p className="text-sm text-suave wrap-anywhere">Ya calificaste a {nombre}.</p>
        ) : (
          <BotonCalificar chat={chat} uid={uid} />
        )}
      </Marco>
    );
  }
  if (avance === 'enReclamo') {
    return (
      <Marco titulo="Reclamo en revisión" oferta={oferta}>
        <p className="text-sm text-suave">
          La administración leerá este chat y decidirá. Mientras tanto pueden seguir escribiendo y
          enviar fotos.
        </p>
      </Marco>
    );
  }

  const yaMarque = chat.realizadoPor.includes(uid);
  const otraMarco = chat.realizadoPor.length > 0 && !yaMarque;
  return (
    <Marco titulo={otraMarco ? `${nombre} marcó el trabajo como realizado` : 'Trabajo en curso'} oferta={oferta}>
      {yaMarque ? (
        <p className="text-sm text-suave">
          Lo marcaste como realizado. Falta que {nombre} lo confirme.
        </p>
      ) : (
        <BotonRealizado chat={chat} />
      )}
      <BotonProblema
        chat={chat}
        uid={uid}
        texto="Tengo un problema"
        puedeCancelar={chat.realizadoPor.length === 0}
      />
    </Marco>
  );
}

interface PropsMarco {
  titulo: string;
  oferta: Oferta | null;
  children?: ReactNode;
}

function Marco({ titulo, oferta, children }: PropsMarco) {
  return (
    <div role="group" aria-label="Avance del trabajo" className="flex flex-col gap-2 rounded-lg bg-exito-claro p-3">
      <div aria-live="polite">
        <p className="font-semibold text-exito wrap-anywhere">{titulo}</p>
        {oferta && (
          <p>
            <span className="font-bold">{formatoPesos(oferta.monto)}</span> ·{' '}
            {formatoFecha(oferta.fecha)}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
