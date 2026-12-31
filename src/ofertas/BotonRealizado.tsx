import { useState } from 'react';
import type { Chat } from '../chats/tipos.ts';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { useServicios } from '../servicios/contexto.ts';

export function BotonRealizado({ chat }: { chat: Chat }) {
  const { ofertas } = useServicios();
  const [preguntando, setPreguntando] = useState(false);
  const cerrar = () => setPreguntando(false);
  return (
    <>
      <Boton onClick={() => setPreguntando(true)}>Marcar como realizado</Boton>
      {preguntando && (
        <Confirmacion
          titulo="¿El trabajo ya se hizo?"
          detalle={`Confirma solo si "${chat.titulo}" está terminado. No se puede deshacer.`}
          textoConfirmar="Sí, está realizado"
          variante="principal"
          accion={() => ofertas.marcarRealizado(chat.jobId)}
          alTerminar={cerrar}
          alCerrar={cerrar}
        />
      )}
    </>
  );
}
