import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
}

/** Ventana emergente. El navegador se encarga del foco y de la tecla Escape. */
export function Dialogo({ titulo, alCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const ventana = ref.current;
    ventana?.showModal();
    return () => ventana?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      onClick={(evento) => {
        if (evento.target === ref.current) alCerrar();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-white text-texto backdrop:bg-texto/60"
    >
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </dialog>
  );
}
