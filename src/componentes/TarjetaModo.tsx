import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface Props {
  a: string;
  icono: LucideIcon;
  colorIcono: string;
  titulo: string;
  descripcion: string;
  chatsSinLeer: number;
}

export function TarjetaModo({ a, icono: Icono, colorIcono, titulo, ...resto }: Props) {
  const { descripcion, chatsSinLeer } = resto;
  return (
    <Link
      to={a}
      className="flex flex-col gap-1 rounded-xl border border-borde bg-white p-5 active:bg-panel"
    >
      <Icono aria-hidden className={`mb-2 size-7 ${colorIcono}`} />
      <span className="text-lg font-semibold">{titulo}</span>
      <span className="text-suave">{descripcion}</span>
      {chatsSinLeer > 0 && (
        <span className="mt-1 self-start rounded-md bg-exito-claro px-2 py-0.5 text-sm font-semibold text-exito">
          {chatsSinLeer === 1 ? '1 chat sin leer' : `${chatsSinLeer} chats sin leer`}
        </span>
      )}
    </Link>
  );
}
