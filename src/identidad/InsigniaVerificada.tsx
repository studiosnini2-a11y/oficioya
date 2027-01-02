import { ShieldCheck } from 'lucide-react';

export function InsigniaVerificada() {
  return (
    <p className="mt-1 flex w-fit items-center gap-1 rounded-md bg-exito-claro px-2 py-0.5 text-sm font-medium text-exito">
      <ShieldCheck aria-hidden className="size-4" />
      Identidad verificada
    </p>
  );
}
