import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface Props {
  a: string;
  icono: LucideIcon;
  colorIcono: string;
  titulo: string;
  descripcion: string;
}

export function TarjetaModo({ a, icono: Icono, colorIcono, titulo, descripcion }: Props) {
  return (
    <Link
      to={a}
      className="flex flex-col gap-1 rounded-xl border border-borde bg-white p-5 active:bg-panel"
    >
      <Icono aria-hidden className={`mb-2 size-7 ${colorIcono}`} />
      <span className="text-lg font-semibold">{titulo}</span>
      <span className="text-suave">{descripcion}</span>
    </Link>
  );
}
