import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

interface PropsComunes {
  nombre: string;
  etiqueta: string;
  ayuda?: string;
  error?: string | undefined;
}

// 16 px como mínimo: con menos, el iPhone acerca la pantalla al escribir.
const ESTILO =
  'min-h-12 w-full rounded-lg border bg-panel px-3 text-base aria-invalid:border-error border-borde';

const idNota = (nombre: string) => `nota-${nombre}`;

function accesibilidad({ nombre, ayuda, error }: PropsComunes) {
  return {
    id: nombre,
    name: nombre,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || ayuda ? idNota(nombre) : undefined,
  };
}

function Marco({ nombre, etiqueta, ayuda, error, children }: PropsComunes & { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={nombre} className="font-medium">
        {etiqueta}
      </label>
      {children}
      {(error || ayuda) && (
        <p id={idNota(nombre)} className={`text-sm ${error ? 'text-error' : 'text-suave'}`}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}

type PropsCampo = PropsComunes & InputHTMLAttributes<HTMLInputElement>;

export function Campo({ nombre, etiqueta, ayuda, error, ...resto }: PropsCampo) {
  const comunes = { nombre, etiqueta, ayuda, error };
  return (
    <Marco {...comunes}>
      <input className={ESTILO} {...accesibilidad(comunes)} {...resto} />
    </Marco>
  );
}

type PropsTexto = PropsComunes & TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Para textos de varias líneas. */
export function CampoTexto({ nombre, etiqueta, ayuda, error, ...resto }: PropsTexto) {
  const comunes = { nombre, etiqueta, ayuda, error };
  return (
    <Marco {...comunes}>
      <textarea className={`${ESTILO} py-2.5`} rows={4} {...accesibilidad(comunes)} {...resto} />
    </Marco>
  );
}

interface PropsLista extends PropsComunes {
  opciones: readonly string[];
  defaultValue: string;
}

export function CampoLista({ opciones, defaultValue, ...comunes }: PropsLista) {
  return (
    <Marco {...comunes}>
      <select className={ESTILO} defaultValue={defaultValue} {...accesibilidad(comunes)}>
        <option value="" disabled>
          Elige una opción
        </option>
        {opciones.map((opcion) => (
          <option key={opcion}>{opcion}</option>
        ))}
      </select>
    </Marco>
  );
}
