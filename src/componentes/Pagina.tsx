import type { ReactNode } from 'react';
import { AvisoDemostracion } from './AvisoDemostracion.tsx';

interface Props {
  /** "angosta" para formularios y menús; "ancha" para listados. */
  ancho?: 'angosta' | 'ancha';
  /** Ocupa justo el alto de la pantalla; el contenido se desplaza por dentro. */
  fija?: boolean;
  children: ReactNode;
}

/** Marco común: ocupa todo el alto y respeta los bordes del celular. */
export function Pagina({ ancho = 'angosta', fija = false, children }: Props) {
  return (
    <div
      className={`mx-auto flex min-h-dvh w-full flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8 md:pt-6 ${fija ? 'h-dvh' : ''} ${
        ancho === 'ancha' ? 'max-w-6xl' : 'max-w-3xl'
      }`}
    >
      <AvisoDemostracion />
      {children}
    </div>
  );
}
