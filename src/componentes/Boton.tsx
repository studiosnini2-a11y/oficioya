import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'principal' | 'secundario' | 'peligro';
}

const ESTILOS = {
  principal: 'bg-marca font-semibold text-white',
  secundario: 'border border-borde bg-white font-medium active:bg-panel',
  peligro: 'bg-error font-semibold text-white',
};

export function Boton({ variante = 'principal', type = 'button', ...resto }: Props) {
  return (
    <button
      type={type}
      className={`flex min-h-12 w-full items-center justify-center rounded-lg px-4 disabled:opacity-60 ${
        ESTILOS[variante]
      }`}
      {...resto}
    />
  );
}
