import type { ReactNode } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { mensajeDeError } from '../cuentas/errores.ts';
import { useMisChats } from './contexto.ts';
import { rolEn, type Rol } from './partes.ts';
import type { Chat } from './tipos.ts';

interface Props {
  uid: string;
  rol: Rol;
  vacio: { titulo: string; detalle: string };
  children: (chats: Chat[]) => ReactNode;
}

/** Los chats en que la persona tiene ese rol, con carga, error y "Ver más". */
export function ListaMisChats({ uid, rol, vacio, children }: Props) {
  const { estado, hayMas, verMas, reintentar } = useMisChats();
  if (estado.tipo === 'cargando') {
    return <p className="py-10 text-center text-suave">Cargando…</p>;
  }
  if (estado.tipo === 'error') {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <Aviso tipo="error">{mensajeDeError(estado.error)}</Aviso>
        <Boton variante="secundario" onClick={reintentar}>
          Reintentar
        </Boton>
      </div>
    );
  }
  const visibles = estado.datos.filter((chat) => rolEn(chat, uid) === rol);
  return (
    <>
      {visibles.length > 0
        ? children(visibles)
        : !hayMas && (
            <div className="px-4 py-10 text-center">
              <p className="font-semibold">{vacio.titulo}</p>
              <p className="mt-1 text-suave">{vacio.detalle}</p>
            </div>
          )}
      {hayMas && (
        <div className="mt-4">
          <Boton variante="secundario" onClick={verMas}>
            Ver más antiguos
          </Boton>
        </div>
      )}
    </>
  );
}
