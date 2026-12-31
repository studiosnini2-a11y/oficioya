import { Link, type LinkProps } from 'react-router';

interface Props extends LinkProps {
  variante?: 'principal' | 'secundario';
}

/** Se ve como un botón, pero lleva a otra pantalla. */
export function EnlaceBoton({ variante = 'principal', ...resto }: Props) {
  return (
    <Link
      className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 ${
        variante === 'principal'
          ? 'bg-marca font-semibold text-white'
          : 'border border-borde bg-white font-medium active:bg-panel'
      }`}
      {...resto}
    />
  );
}
