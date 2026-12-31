import { Outlet } from 'react-router';
import type { Pestana } from '../rutas/pestanas.ts';
import { AvisoInvitado } from './AvisoInvitado.tsx';
import { BarraPestanas } from './BarraPestanas.tsx';
import { Encabezado } from './Encabezado.tsx';
import { Pagina } from './Pagina.tsx';

interface Props {
  titulo: string;
  pestanas: Pestana[];
}

export function MarcoModo({ titulo, pestanas }: Props) {
  return (
    <Pagina ancho="ancha">
      <Encabezado volver={{ a: '/', etiqueta: titulo }} />
      <AvisoInvitado />
      <main className="flex flex-1 flex-col py-5 md:order-2">
        <Outlet />
      </main>
      <BarraPestanas pestanas={pestanas} />
    </Pagina>
  );
}
