import { otraPersona } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { BotonCalificar } from './BotonCalificar.tsx';

/** Ofrece calificar, o dice por qué ya no se puede. Para trabajos terminados. */
export function Calificar({ chat, uid }: { chat: Chat; uid: string }) {
  if (chat.puedenCalificar && !chat.puedenCalificar.includes(uid)) {
    return (
      <p className="text-sm text-suave">
        Al resolver el reclamo, la administración decidió que no calificas este trabajo.
      </p>
    );
  }
  if (chat.calificadoPor.includes(uid)) {
    return (
      <p className="text-sm text-suave wrap-anywhere">
        Ya calificaste a {otraPersona(chat, uid).nombre}.
      </p>
    );
  }
  return <BotonCalificar chat={chat} uid={uid} />;
}
