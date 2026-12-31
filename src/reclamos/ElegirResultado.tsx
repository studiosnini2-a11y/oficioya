const OPCIONES = [
  ['COMPLETED', 'Realizado', 'Se hizo el trabajo. Las dos personas podrán calificarse.'],
  ['CANCELLED', 'Cancelado', 'No se hizo como se acordó. El chat se cierra y no hay calificaciones.'],
] as const;

export function ElegirResultado({ error }: { error?: string | undefined }) {
  return (
    <fieldset aria-describedby={error ? 'resultado-error' : undefined}>
      <legend className="font-medium">¿Cómo queda el trabajo?</legend>
      <div className="mt-1 flex flex-col gap-2">
        {OPCIONES.map(([valor, nombre, detalle]) => (
          <label
            key={valor}
            className="flex min-h-12 items-start gap-3 rounded-lg border border-borde p-3 has-checked:border-marca has-checked:bg-panel"
          >
            <input type="radio" name="resultado" value={valor} className="mt-1 size-4 accent-marca" />
            <span>
              <span className="font-semibold">{nombre}</span>
              <span className="block text-sm text-suave">{detalle}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id="resultado-error" className="text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
