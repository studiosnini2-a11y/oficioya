import { useState, type FormEvent } from 'react';
import { otraPersona } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { CampoTexto } from '../componentes/Campo.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { validarFormulario, type ErroresCampos } from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { useServicios } from '../servicios/contexto.ts';
import { esquemaCalificacion } from './esquema.ts';
import { ElegirEstrellas } from './Estrellas.tsx';

/** Califica a la otra persona del chat. Se ofrece solo si aún no se hizo. */
export function BotonCalificar({ chat, uid }: { chat: Chat; uid: string }) {
  const [abierto, setAbierto] = useState(false);
  const titulo = `Calificar a ${otraPersona(chat, uid).nombre}`;
  return (
    <>
      <Boton onClick={() => setAbierto(true)}>{titulo}</Boton>
      {abierto && <Formulario chat={chat} titulo={titulo} alCerrar={() => setAbierto(false)} />}
    </>
  );
}

interface Props {
  chat: Chat;
  titulo: string;
  alCerrar: () => void;
}

function Formulario({ chat, titulo, alCerrar }: Props) {
  const { calificaciones } = useServicios();
  const { enviando, error, enviar } = useEnvio();
  const [nota, setNota] = useState<number | null>(null);
  const [errores, setErrores] = useState<ErroresCampos>({});

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarFormulario(esquemaCalificacion, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (!validacion.ok) return;
    if (await enviar(() => calificaciones.calificar(chat.jobId, validacion.datos))) alCerrar();
  }

  return (
    <Dialogo titulo={titulo} alCerrar={() => !enviando && alCerrar()}>
      <h2 className="text-lg font-bold wrap-anywhere">{titulo}</h2>
      <p className="text-suave wrap-anywhere">Por "{chat.titulo}".</p>
      <form noValidate onSubmit={alEnviar} className="flex flex-col gap-4">
        <ElegirEstrellas nota={nota} alCambiar={setNota} error={errores.nota} />
        <CampoTexto
          nombre="comentario"
          etiqueta="Comentario (opcional)"
          ayuda="Lo verá cualquiera en su perfil, con tu nombre. No escribas teléfonos ni direcciones."
          error={errores.comentario}
          rows={3}
        />
        {error && <Aviso tipo="error">{error}</Aviso>}
        <p className="text-sm text-suave">Una vez enviada, no se puede cambiar.</p>
        <div className="flex flex-col gap-2">
          <Boton type="submit" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar calificación'}
          </Boton>
          <Boton variante="secundario" disabled={enviando} onClick={alCerrar}>
            Volver
          </Boton>
        </div>
      </form>
    </Dialogo>
  );
}
