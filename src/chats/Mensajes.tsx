import { useEffect, useRef, useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { mensajeDeError } from '../cuentas/errores.ts';
import { GaleriaFotos } from '../fotos/GaleriaFotos.tsx';
import { carpetaChat } from '../fotos/rutas.ts';
import { formatoMomento } from '../publicaciones/formato.ts';
import { useServicios } from '../servicios/contexto.ts';
import type { Chat, Mensaje } from './tipos.ts';
import { useEscucha } from './useEscucha.ts';
import { useMarcarLeido } from './useMarcarLeido.ts';

const POR_PAGINA = 30;

interface Props {
  chat: Chat;
  uid: string;
  /** Lo revisa la administración: no marca como leído y muestra quién escribió. */
  soloMirar?: boolean;
}

export function Mensajes({ chat, uid, soloMirar = false }: Props) {
  const { chats } = useServicios();
  const [limite, setLimite] = useState(POR_PAGINA);
  const { estado, reintentar } = useEscucha<Mensaje[]>(chat.id, limite, (oyente) =>
    chats.escucharMensajes(chat.id, limite, oyente),
  );
  const mensajes = estado.tipo === 'lista' ? estado.datos : [];
  useMarcarLeido(chat, uid, estado.tipo === 'lista' && !soloMirar);

  // Al enviar, vuelve al final aunque se estuviera leyendo algo antiguo.
  const marco = useRef<HTMLDivElement>(null);
  const ultimo = mensajes.at(-1);
  const ultimoPropio = ultimo?.autorId === uid ? ultimo.id : null;
  useEffect(() => {
    if (ultimoPropio && marco.current) marco.current.scrollTop = 0;
  }, [ultimoPropio]);

  return (
    // Invertido: el navegador parte abajo y conserva la posición al cargar anteriores.
    <div
      ref={marco}
      role="region"
      aria-label="Mensajes"
      tabIndex={0}
      className="mt-3 flex min-h-0 flex-1 flex-col-reverse overflow-y-auto rounded-xl border border-borde bg-panel p-3"
    >
      <div className="mb-auto flex flex-col gap-3">
        {estado.tipo === 'cargando' && <p className="text-center text-suave">Cargando…</p>}
        {estado.tipo === 'error' && (
          <>
            <Aviso tipo="error">{mensajeDeError(estado.error)}</Aviso>
            <Boton variante="secundario" onClick={reintentar}>
              Reintentar
            </Boton>
          </>
        )}
        {mensajes.length >= limite && (
          <Boton variante="secundario" onClick={() => setLimite((n) => n + POR_PAGINA)}>
            Ver mensajes anteriores
          </Boton>
        )}
        <ol aria-live="polite" className="flex flex-col gap-3">
          {mensajes.map((mensaje) => (
            <Globo
              key={mensaje.id}
              mensaje={mensaje}
              chat={chat}
              uid={uid}
              mostrarAutor={soloMirar}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}

interface PropsGlobo {
  mensaje: Mensaje;
  chat: Chat;
  uid: string;
  mostrarAutor: boolean;
}

function Globo({ mensaje, chat, uid, mostrarAutor }: PropsGlobo) {
  const { autorId, tipo, texto, foto, creadoEn } = mensaje;
  const momento = <time dateTime={creadoEn.toISOString()}>{formatoMomento(creadoEn)}</time>;
  if (tipo === 'aviso') {
    return (
      <li className="mx-auto max-w-[85%] rounded-lg bg-white px-3 py-2 text-center text-sm text-suave">
        <p className="wrap-anywhere">{texto}</p>
        <p className="text-xs">{momento}</p>
      </li>
    );
  }
  const esPropio = autorId === uid;
  const autor = autorId === chat.clientId ? chat.clientNombre : chat.workerNombre;
  return (
    <li
      className={`flex max-w-[85%] flex-col gap-2 rounded-xl px-3 py-2 ${
        esPropio ? 'self-end bg-marca text-white' : 'self-start border border-borde bg-white'
      }`}
    >
      <span className={mostrarAutor ? 'text-sm font-semibold' : 'sr-only'}>
        {esPropio ? 'Tú' : autor}:
      </span>
      {foto && (
        <GaleriaFotos
          carpeta={carpetaChat({ chatId: chat.id, autorId })}
          fotos={[foto]}
          descripcion="la conversación"
          tamano="size-44"
        />
      )}
      {texto && <p className="whitespace-pre-line wrap-anywhere">{texto}</p>}
      <p className={`text-right text-xs ${esPropio ? 'text-white/80' : 'text-suave'}`}>{momento}</p>
    </li>
  );
}
