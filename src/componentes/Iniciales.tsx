interface Props {
  nombre: string;
  className: string;
}

/** Reemplaza a la foto de perfil, que llega en la etapa 2. */
export function Iniciales({ nombre, className }: Props) {
  const palabras = nombre.trim().split(/\s+/);
  const letras = [palabras[0], palabras.length > 1 ? palabras.at(-1) : undefined]
    .map((palabra) => [...(palabra ?? '')][0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${className}`}
    >
      {letras}
    </span>
  );
}
