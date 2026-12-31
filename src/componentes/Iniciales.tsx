interface Props {
  nombre: string;
  className: string;
}

/** Se muestra cuando no hay foto de perfil. */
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
