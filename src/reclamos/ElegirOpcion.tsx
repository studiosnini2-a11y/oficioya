interface Props {
  nombre: string;
  pregunta: string;
  opciones: readonly { valor: string; texto: string; detalle?: string }[];
  error?: string | undefined;
}

/** Una pregunta con opciones a la vista. Ninguna viene elegida. */
export function ElegirOpcion({ nombre, pregunta, opciones, error }: Props) {
  const idError = `${nombre}-error`;
  return (
    <fieldset aria-describedby={error ? idError : undefined}>
      <legend className="font-medium">{pregunta}</legend>
      <div className="mt-1 flex flex-col gap-2">
        {opciones.map(({ valor, texto, detalle }) => (
          <label
            key={valor}
            className="flex min-h-12 items-start gap-3 rounded-lg border border-borde p-3 has-checked:border-marca has-checked:bg-panel"
          >
            <input type="radio" name={nombre} value={valor} className="mt-1 size-4 accent-marca" />
            <span className="wrap-anywhere">
              <span className="font-semibold">{texto}</span>
              {detalle && <span className="block text-sm text-suave">{detalle}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={idError} className="text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
