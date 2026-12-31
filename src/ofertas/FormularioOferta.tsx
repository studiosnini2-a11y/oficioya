import { useState, type FormEvent } from 'react';
import type { Chat } from '../chats/tipos.ts';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { validarFormulario, type ErroresCampos } from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { esquemaOferta } from '../publicaciones/esquemas.ts';
import { paraCampoFecha } from '../publicaciones/formato.ts';
import { useServicios } from '../servicios/contexto.ts';
import { PAGO_POR_FUERA } from './textos.ts';

interface Props {
  chat: Chat;
  inicial: { monto: number; fecha: Date | null };
  alCerrar: () => void;
}

export function FormularioOferta({ chat, inicial, alCerrar }: Props) {
  const { ofertas } = useServicios();
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});
  // Una fecha que ya pasó no sirve de punto de partida.
  const [fechaInicial] = useState(() =>
    inicial.fecha && inicial.fecha.getTime() > Date.now() ? paraCampoFecha(inicial.fecha) : '',
  );

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarFormulario(esquemaOferta, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (!validacion.ok) return;
    if (await enviar(() => ofertas.enviar(chat.jobId, chat.workerId, validacion.datos))) alCerrar();
  }

  return (
    <form noValidate onSubmit={alEnviar} className="flex flex-col gap-4">
      <Campo
        nombre="monto"
        etiqueta="Monto en pesos"
        ayuda="Por todo el trabajo. Mínimo $5.000."
        error={errores.monto}
        defaultValue={inicial.monto}
        inputMode="numeric"
        autoComplete="off"
      />
      <Campo
        nombre="fecha"
        etiqueta="Fecha y hora acordada"
        ayuda={`Cuándo irá ${chat.workerNombre}.`}
        error={errores.fecha}
        type="datetime-local"
        defaultValue={fechaInicial}
      />
      <p className="text-sm text-suave">{PAGO_POR_FUERA}</p>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="flex flex-col gap-2">
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Confirmar y enviar'}
        </Boton>
        <Boton variante="secundario" disabled={enviando} onClick={alCerrar}>
          Volver
        </Boton>
      </div>
    </form>
  );
}
