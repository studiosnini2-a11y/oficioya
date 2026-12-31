import { useState } from 'react';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { useServicios } from '../servicios/contexto.ts';
import type { Chat } from './tipos.ts';

export function BotonRetirar({ chat }: { chat: Chat }) {
  const { chats } = useServicios();
  const [preguntando, setPreguntando] = useState(false);
  return (
    <>
      <Boton
        variante="secundario"
        aria-label={`Retirar postulación a ${chat.titulo}`}
        onClick={() => setPreguntando(true)}
      >
        Retirar
      </Boton>
      {preguntando && (
        <Confirmacion
          titulo="¿Retirar tu postulación?"
          detalle={`Avisaremos a ${chat.clientNombre} y ya no podrán escribirse por "${chat.titulo}". Puedes volver a postular mientras siga publicado.`}
          textoConfirmar="Sí, retirar"
          accion={() => chats.retirarPostulacion(chat.jobId)}
          alTerminar={() => setPreguntando(false)}
          alCerrar={() => setPreguntando(false)}
        />
      )}
    </>
  );
}
