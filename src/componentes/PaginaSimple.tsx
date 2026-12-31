import type { ReactNode } from 'react';
import { Encabezado } from './Encabezado.tsx';
import { Pagina } from './Pagina.tsx';

interface Props {
  volverA: string;
  etiquetaVolver: string;
  children: ReactNode;
}

export function PaginaSimple({ volverA, etiquetaVolver, children }: Props) {
  return (
    <Pagina>
      <Encabezado volver={{ a: volverA, etiqueta: etiquetaVolver }} mostrarPerfil={false} />
      <main className="flex flex-1 flex-col py-5">{children}</main>
    </Pagina>
  );
}
