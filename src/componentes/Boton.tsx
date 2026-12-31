import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'principal' | 'secundario';
}

export function Boton({ variante = 'principal', type = 'button', ...resto }: Props) {
  return (
    <button
      type={type}
      className={`flex min-h-12 w-full items-center justify-center rounded-lg px-4 disabled:opacity-60 ${
        variante === 'principal'
          ? 'bg-marca font-semibold text-white'
          : 'border border-borde bg-white font-medium active:bg-panel'
      }`}
      {...resto}
    />
  );
}
