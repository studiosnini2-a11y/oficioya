import { useSearchParams } from 'react-router';
import { FilaChat } from '../chats/FilaChat.tsx';
import { ListaMisChats } from '../chats/ListaMisChats.tsx';
import type { Rol } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { PideCuenta } from '../componentes/PideCuenta.tsx';
import { SelectorVista } from '../componentes/SelectorVista.tsx';
import { useSesion } from '../cuentas/contexto.ts';

const DETALLE_VACIO: Record<Rol, string> = {
  empleador: 'Se abre uno cuando un trabajador postula a lo que publicaste o cuando contratas directo.',
  trabajador: 'Se abre uno cuando postulas a una oferta o te contratan directo.',
};

export function PantallaChats({ rol }: { rol: Rol }) {
  const { estado } = useSesion();
  const [parametros, cambiar] = useSearchParams();
  // Un trabajador tiene un solo chat por trabajo: agrupar no le sirve.
  const sePuedeAgrupar = rol === 'empleador';
  const porTrabajo = sePuedeAgrupar && parametros.get('vista') === 'trabajo';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Chats</h1>
        {sePuedeAgrupar && estado.tipo === 'activa' && (
          <SelectorVista
            etiqueta="Ordenar chats"
            opciones={[
              { valor: 'persona', texto: 'Por persona' },
              { valor: 'trabajo', texto: 'Por trabajo' },
            ]}
            actual={porTrabajo ? 'trabajo' : 'persona'}
            alElegir={(vista) =>
              cambiar(vista === 'trabajo' ? { vista } : {}, { replace: true })
            }
          />
        )}
      </div>
      {estado.tipo === 'activa' ? (
        <ListaMisChats
          uid={estado.usuario.uid}
          rol={rol}
          vacio={{ titulo: 'Sin chats todavía', detalle: DETALLE_VACIO[rol] }}
        >
          {(chats) =>
            porTrabajo ? (
              <PorTrabajo chats={chats} uid={estado.usuario.uid} />
            ) : (
              <Filas chats={chats} uid={estado.usuario.uid} />
            )
          }
        </ListaMisChats>
      ) : (
        <PideCuenta para="chatear" />
      )}
    </>
  );
}

interface PropsFilas {
  chats: Chat[];
  uid: string;
  mostrarTitulo?: boolean;
}

function Filas({ chats, uid, mostrarTitulo }: PropsFilas) {
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {chats.map((chat) => (
        <li key={chat.id}>
          <FilaChat chat={chat} uid={uid} mostrarTitulo={mostrarTitulo} />
        </li>
      ))}
    </ul>
  );
}

function PorTrabajo({ chats, uid }: { chats: Chat[]; uid: string }) {
  const grupos = new Map<string, Chat[]>();
  for (const chat of chats) grupos.set(chat.jobId, [...(grupos.get(chat.jobId) ?? []), chat]);
  return [...grupos].map(([jobId, delTrabajo]) => (
    <section key={jobId} className="mt-5">
      <h2 className="font-semibold text-exito wrap-anywhere">
        {delTrabajo[0]?.titulo} ({delTrabajo.length})
      </h2>
      <Filas chats={delTrabajo} uid={uid} mostrarTitulo={false} />
    </section>
  ));
}
