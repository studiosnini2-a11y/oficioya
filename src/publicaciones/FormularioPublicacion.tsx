import { useState, type FormEvent, type ReactNode } from 'react';
import type { z } from 'zod';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo, CampoLista, CampoTexto } from '../componentes/Campo.tsx';
import { COMUNAS } from '../cuentas/comunas.ts';
import { validarFormulario, type ErroresCampos } from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { SelectorFotos, type FotoElegida } from '../fotos/SelectorFotos.tsx';
import { CATEGORIAS } from './categorias.ts';
import type { DatosPublicacion, FotoPorGuardar } from './tipos.ts';

interface Props<T> {
  esquema: z.ZodType<T>;
  /** null al publicar por primera vez. */
  inicial: (DatosPublicacion & { fotos: string[] }) | null;
  comunaSugerida: string;
  /** El oficio ya está decidido: se muestra, pero no se elige. */
  categoriaFija?: string;
  textoEnviar?: string;
  /** Qué pasará al enviarlo. Se lee antes del botón. */
  nota?: string;
  textos: {
    ejemploTitulo: string;
    ayudaDescripcion: string;
    monto: string;
    ayudaMonto: string;
    fotos: string;
  };
  fotos: { maximo: number; carpeta: string };
  /** Campos propios de un tipo de publicación. */
  extra?: (errores: ErroresCampos) => ReactNode;
  guardar: (datos: T, fotos: FotoPorGuardar[]) => Promise<void>;
  alGuardar?: () => void;
}

export function FormularioPublicacion<T>(props: Props<T>) {
  const { esquema, inicial, comunaSugerida, categoriaFija, nota, textos, fotos, extra } = props;
  const { textoEnviar = inicial ? 'Guardar cambios' : 'Publicar', guardar, alGuardar } = props;
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [elegidas, setElegidas] = useState<FotoElegida[]>(
    () => inicial?.fotos.map((foto) => ({ foto, vista: null })) ?? [],
  );

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const validacion = validarFormulario(esquema, new FormData(formulario));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (!validacion.ok) {
      const primero = Object.keys(validacion.errores)[0];
      const campo = primero && formulario.elements.namedItem(primero);
      if (campo instanceof HTMLElement) campo.focus();
      return;
    }
    const listo = await enviar(() =>
      guardar(
        validacion.datos,
        elegidas.map(({ foto }) => foto),
      ),
    );
    if (listo) alGuardar?.();
  }

  return (
    <form
      noValidate
      onSubmit={alEnviar}
      className="mt-4 flex flex-col gap-4 rounded-xl border border-borde bg-white p-4"
    >
      <Campo
        nombre="titulo"
        etiqueta="Título"
        ayuda={textos.ejemploTitulo}
        error={errores.titulo}
        defaultValue={inicial?.titulo}
        maxLength={80}
      />
      {categoriaFija ? (
        <p>
          <span className="font-medium">Oficio:</span> {categoriaFija}
          <input type="hidden" name="categoria" value={categoriaFija} />
        </p>
      ) : (
        <CampoLista
          nombre="categoria"
          etiqueta="Oficio"
          opciones={CATEGORIAS}
          error={errores.categoria}
          defaultValue={inicial?.categoria ?? ''}
        />
      )}
      <CampoLista
        nombre="comuna"
        etiqueta="Comuna"
        opciones={COMUNAS}
        error={errores.comuna}
        defaultValue={inicial?.comuna ?? comunaSugerida}
      />
      <Campo
        nombre="monto"
        etiqueta={textos.monto}
        ayuda={textos.ayudaMonto}
        error={errores.monto}
        defaultValue={inicial?.monto}
        inputMode="numeric"
        autoComplete="off"
      />
      {extra?.(errores)}
      <CampoTexto
        nombre="descripcion"
        etiqueta="Descripción"
        ayuda={textos.ayudaDescripcion}
        error={errores.descripcion}
        defaultValue={inicial?.descripcion}
        maxLength={1000}
      />
      <SelectorFotos
        etiqueta={textos.fotos}
        maximo={fotos.maximo}
        carpeta={fotos.carpeta}
        elegidas={elegidas}
        alCambiar={setElegidas}
        desactivado={enviando}
      />
      {nota && <p className="rounded-lg bg-panel px-3 py-2 text-sm">{nota}</p>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Guardando…' : textoEnviar}
      </Boton>
    </form>
  );
}
