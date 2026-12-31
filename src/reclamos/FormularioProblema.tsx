import { useState, type FormEvent, type ReactNode } from 'react';
import type { z } from 'zod';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { validarFormulario, type ErroresCampos } from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';

interface Props<T> {
  esquema: z.ZodType<T>;
  textoEnviar: string;
  enviar: (datos: T) => Promise<void>;
  /** Solo si se guardó. */
  alTerminar: () => void;
  alVolver?: () => void;
  children: (errores: ErroresCampos) => ReactNode;
}

/** Valida, envía y muestra el error. Lo usan cancelar, reclamar, resolver y revisar publicaciones. */
export function FormularioProblema<T>(props: Props<T>) {
  const { esquema, textoEnviar, enviar: guardar, alTerminar, alVolver, children } = props;
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarFormulario(esquema, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (!validacion.ok) return;
    if (await enviar(() => guardar(validacion.datos))) alTerminar();
  }

  return (
    <form noValidate onSubmit={alEnviar} className="flex flex-col gap-4">
      {children(errores)}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="flex flex-col gap-2">
        <Boton type="submit" variante="peligro" disabled={enviando}>
          {enviando ? 'Enviando…' : textoEnviar}
        </Boton>
        {alVolver && (
          <Boton variante="secundario" disabled={enviando} onClick={alVolver}>
            Volver
          </Boton>
        )}
      </div>
    </form>
  );
}
