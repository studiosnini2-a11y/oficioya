import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface Props {
  a: string;
  /** A dónde vuelve la pantalla que se abre, si puede venir de varias. */
  desde?: string;
  icono: LucideIcon;
  etiqueta: string;
}

export function FilaMenu({ a, desde, icono: Icono, etiqueta }: Props) {
  return (
    <li>
      <Link to={a} state={desde && { desde }} className="flex min-h-14 items-center gap-3 px-4 active:bg-panel">
        <Icono aria-hidden className="size-5 text-marca" />
        <span className="flex-1">{etiqueta}</span>
        <ChevronRight aria-hidden className="size-4 text-suave" />
      </Link>
    </li>
  );
}
