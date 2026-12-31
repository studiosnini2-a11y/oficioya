interface Props<T extends string> {
  /** Para quien usa lector de pantalla: qué se elige. */
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  actual: T;
  alElegir: (valor: T) => void;
}

/** Dos o tres botones juntos para cambiar lo que muestra una lista. */
export function SelectorVista<T extends string>(props: Props<T>) {
  const { etiqueta, opciones, actual, alElegir } = props;
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="flex rounded-lg border border-borde bg-white p-1"
    >
      {opciones.map(({ valor, texto }) => (
        <button
          key={valor}
          type="button"
          aria-pressed={valor === actual}
          onClick={() => alElegir(valor)}
          className={`min-h-11 rounded-md px-3 text-sm ${
            valor === actual ? 'bg-exito font-semibold text-white' : 'text-suave'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}
