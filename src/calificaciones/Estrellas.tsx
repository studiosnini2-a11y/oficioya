import { Star } from 'lucide-react';

const NOTAS = [1, 2, 3, 4, 5];
const llena = 'fill-estrella text-estrella';
const vacia = 'fill-white text-borde';

/** Muestra una nota ya puesta. */
export function Estrellas({ nota }: { nota: number }) {
  return (
    <span role="img" aria-label={`${nota} de 5 estrellas`} className="flex">
      {NOTAS.map((n) => (
        <Star key={n} aria-hidden className={`size-5 ${n <= nota ? llena : vacia}`} />
      ))}
    </span>
  );
}

interface Props {
  nota: number | null;
  alCambiar: (nota: number) => void;
  error?: string | undefined;
}

/** Son opciones de un formulario: también se eligen con el teclado. */
export function ElegirEstrellas({ nota, alCambiar, error }: Props) {
  return (
    <fieldset aria-describedby={error ? 'nota-error' : undefined}>
      <legend className="font-medium">Tu nota</legend>
      <div className="mt-1 flex justify-center">
        {NOTAS.map((n) => (
          <label
            key={n}
            className="flex size-13 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-marca"
          >
            <input
              type="radio"
              name="nota"
              value={n}
              checked={nota === n}
              onChange={() => alCambiar(n)}
              aria-label={n === 1 ? '1 estrella' : `${n} estrellas`}
              className="sr-only"
            />
            <Star aria-hidden className={`size-10 ${n <= (nota ?? 0) ? llena : vacia}`} />
          </label>
        ))}
      </div>
      {error && (
        <p id="nota-error" className="text-center text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
