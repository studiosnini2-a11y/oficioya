import type { ReactNode } from 'react';

interface Props {
  tipo: 'error' | 'exito';
  children: ReactNode;
}

export function Aviso({ tipo, children }: Props) {
  return (
    <p
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`rounded-lg px-3 py-2 text-sm ${
        tipo === 'error' ? 'bg-error-claro text-error' : 'bg-exito-claro text-exito'
      }`}
    >
      {children}
    </p>
  );
}
