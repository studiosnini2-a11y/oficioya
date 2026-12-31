import { Hammer } from 'lucide-react';

interface Props {
  titulo: string;
  descripcion: string;
}

/** Pantalla que aún no funciona. Lo dice claramente, sin datos inventados. */
export function PantallaPendiente({ titulo, descripcion }: Props) {
  return (
    <>
      <h1 className="text-xl font-bold">{titulo}</h1>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        <Hammer aria-hidden className="size-8 text-marca" />
        <p className="mt-3 text-lg font-semibold">Estamos construyendo esta parte</p>
        <p className="mt-1 max-w-sm text-suave">{descripcion}</p>
      </div>
    </>
  );
}
