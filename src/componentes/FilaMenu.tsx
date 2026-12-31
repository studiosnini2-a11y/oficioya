import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface Props {
  a: string;
  icono: LucideIcon;
  etiqueta: string;
}

export function FilaMenu({ a, icono: Icono, etiqueta }: Props) {
  return (
    <li>
      <Link to={a} className="flex min-h-14 items-center gap-3 px-4 active:bg-panel">
        <Icono aria-hidden className="size-5 text-marca" />
        <span className="flex-1">{etiqueta}</span>
        <ChevronRight aria-hidden className="size-4 text-suave" />
      </Link>
    </li>
  );
}
