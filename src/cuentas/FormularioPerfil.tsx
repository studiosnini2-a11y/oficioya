import { useState, type FormEvent } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo, CampoLista } from '../componentes/Campo.tsx';
import { COMUNAS } from './comunas.ts';
import { useSesion } from './contexto.ts';
import { esquemaPerfil, validarFormulario, type ErroresCampos } from './esquemas.ts';
import { useEnvio } from './useEnvio.ts';

interface Props {
  inicial: { nombre: string; comuna: string; telefono: string | null };
  /** El nombre verificado es el del carnet: ya no se cambia. */
  nombreFijo?: boolean;
  textoBoton: string;
}

export function FormularioPerfil({ inicial, nombreFijo = false, textoBoton }: Props) {
  const { guardarPerfil } = useSesion();
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [guardado, setGuardado] = useState(false);

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardado(false);
    const validacion = validarFormulario(esquemaPerfil, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (validacion.ok) setGuardado(await enviar(() => guardarPerfil(validacion.datos)));
  }

  return (
    <form
      noValidate
      onSubmit={alEnviar}
      onChange={() => setGuardado(false)}
      className="mt-4 flex flex-col gap-4 rounded-xl border border-borde bg-white p-4"
    >
      <Campo
        nombre="nombre"
        etiqueta="Nombre"
        ayuda={
          nombreFijo
            ? 'No se puede cambiar, porque con él verificaste tu identidad.'
            : 'Se muestra en tu perfil y en lo que publiques.'
        }
        readOnly={nombreFijo}
        error={errores.nombre}
        defaultValue={inicial.nombre}
        autoComplete="name"
        maxLength={60}
      />
      <CampoLista
        nombre="comuna"
        etiqueta="Comuna"
        opciones={COMUNAS}
        error={errores.comuna}
        defaultValue={inicial.comuna}
      />
      <Campo
        nombre="telefono"
        etiqueta="Teléfono (opcional)"
        ayuda="Es privado: solo tú puedes verlo."
        error={errores.telefono}
        defaultValue={inicial.telefono ?? ''}
        type="tel"
        autoComplete="tel"
      />
      {error && <Aviso tipo="error">{error}</Aviso>}
      {guardado && <Aviso tipo="exito">Tus datos quedaron guardados.</Aviso>}
      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Guardando…' : textoBoton}
      </Boton>
    </form>
  );
}
