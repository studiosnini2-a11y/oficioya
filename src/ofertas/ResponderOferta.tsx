import { useState } from 'react';
import type { Chat } from '../chats/tipos.ts';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { formatoFecha, formatoPesos } from '../publicaciones/formato.ts';
import { useServicios } from '../servicios/contexto.ts';
import { PAGO_POR_FUERA } from './textos.ts';
import type { Oferta } from './tipos.ts';

/** Solo lo ve el trabajador. Al confirmar se responde la oferta que se leyó. */
export function ResponderOferta({ chat, oferta }: { chat: Chat; oferta: Oferta }) {
  const { ofertas } = useServicios();
  const [pregunta, setPregunta] = useState<{ acepta: boolean; oferta: Oferta } | null>(null);
  const cerrar = () => setPregunta(null);
  return (
    <div className="flex gap-2">
      <Boton onClick={() => setPregunta({ acepta: true, oferta })}>Aceptar</Boton>
      <Boton variante="secundario" onClick={() => setPregunta({ acepta: false, oferta })}>
        Rechazar
      </Boton>
      {pregunta && (
        <Confirmacion
          titulo={pregunta.acepta ? '¿Aceptar esta oferta?' : '¿Rechazar esta oferta?'}
          detalle={
            pregunta.acepta
              ? `Harás "${chat.titulo}" el ${formatoFecha(pregunta.oferta.fecha)}, por ${formatoPesos(pregunta.oferta.monto)}. ${PAGO_POR_FUERA}`
              : `Avisaremos a ${chat.clientNombre}. Pueden seguir conversando y te puede enviar otra.`
          }
          textoConfirmar={pregunta.acepta ? 'Sí, aceptar' : 'Sí, rechazar'}
          variante={pregunta.acepta ? 'principal' : 'peligro'}
          accion={() => ofertas.responder(chat.jobId, pregunta.oferta.id, pregunta.acepta)}
          alTerminar={cerrar}
          alCerrar={cerrar}
        />
      )}
    </div>
  );
}
