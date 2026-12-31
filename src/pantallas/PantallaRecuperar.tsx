import { useState, type FormEvent } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import {
  esquemaRecuperacion,
  validarFormulario,
  type ErroresCampos,
} from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';

export function PantallaRecuperar() {
  const { acceso } = useSesion();
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [enviado, setEnviado] = useState(false);

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviado(false);
    const validacion = validarFormulario(esquemaRecuperacion, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (validacion.ok) {
      setEnviado(await enviar(() => acceso.enviarRecuperacion(validacion.datos.correo)));
    }
  }

  return (
    <PaginaSimple volverA="/ingresar" etiquetaVolver="Iniciar sesión">
      <h1 className="text-xl font-bold">Recuperar contraseña</h1>
      <p className="mt-1 text-suave">Te enviaremos un enlace para crear una nueva.</p>
      <form
        noValidate
        onSubmit={alEnviar}
        className="mt-4 flex flex-col gap-4 rounded-xl border border-borde bg-white p-4"
      >
        <Campo
          nombre="correo"
          etiqueta="Correo electrónico"
          error={errores.correo}
          type="email"
          autoComplete="email"
        />
        {error && <Aviso tipo="error">{error}</Aviso>}
        {enviado && (
          <Aviso tipo="exito">
            Si hay una cuenta con ese correo, te llegará el enlace. Revisa también el correo no
            deseado.
          </Aviso>
        )}
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar enlace'}
        </Boton>
      </form>
    </PaginaSimple>
  );
}
