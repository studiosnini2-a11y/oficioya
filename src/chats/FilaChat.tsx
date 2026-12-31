import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '../fotos/Avatar.tsx';
import { formatoMomento } from '../publicaciones/formato.ts';
import { motivoCierre, otraPersona, sinLeer } from './partes.ts';
import type { Chat } from './tipos.ts';

interface Props {
  chat: Chat;
  uid: string;
  /** Falso cuando el título ya encabeza el grupo. */
  mostrarTitulo?: boolean;
}

function resumen({ ultimo }: Chat, uid: string) {
  const texto = ultimo.texto || (ultimo.conFoto ? 'Foto' : '');
  return ultimo.autorId === uid ? `Tú: ${texto}` : texto;
}

export function FilaChat({ chat, uid, mostrarTitulo = true }: Props) {
  const persona = otraPersona(chat, uid);
  const nuevos = sinLeer(chat, uid);
  const cierre = motivoCierre(chat);
  return (
    <Link
      to={`/chats/${chat.id}`}
      className={`flex items-center gap-3 rounded-xl border p-3 active:bg-panel ${
        nuevos > 0 ? 'border-exito bg-exito-claro' : 'border-borde bg-white'
      }`}
    >
      <Avatar
        uid={persona.uid}
        nombre={persona.nombre}
        foto={persona.foto}
        className="size-11 bg-marca text-sm text-white"
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate ${nuevos > 0 ? 'font-bold' : 'font-semibold'}`}>
            {persona.nombre}
          </span>
          <span className="shrink-0 text-xs text-suave">{formatoMomento(chat.ultimoEn)}</span>
        </span>
        {mostrarTitulo && <span className="block truncate text-sm">{chat.titulo}</span>}
        <span className="block truncate text-sm text-suave">{resumen(chat, uid)}</span>
        {cierre && <span className="block text-sm font-medium text-error">{cierre}</span>}
      </span>
      {nuevos > 0 && (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-exito px-1.5 text-sm font-bold text-white">
          {nuevos} <span className="sr-only">sin leer</span>
        </span>
      )}
      <ChevronRight aria-hidden className="size-4 shrink-0 text-suave" />
    </Link>
  );
}
