import { useState } from 'react';
import type { Chat } from '../chats/tipos.ts';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';
import { FormularioOferta } from './FormularioOferta.tsx';

interface Props {
  chat: Chat;
  texto: string;
  variante?: 'principal' | 'secundario';
}

/** Abre el formulario de la oferta. Solo lo ve quien contrata. */
export function BotonOferta({ chat, texto, variante }: Props) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  return (
    <>
      <Boton variante={variante} onClick={() => setAbierto(true)}>
        {texto}
      </Boton>
      {abierto && (
        <Dialogo titulo={texto} alCerrar={cerrar}>
          <h2 className="text-lg font-bold">{texto}</h2>
          <Contenido chat={chat} alCerrar={cerrar} />
        </Dialogo>
      )}
    </>
  );
}

/** Parte de la última oferta o, si no hay, de lo que se publicó. */
function Contenido({ chat, alCerrar }: { chat: Chat; alCerrar: () => void }) {
  const { publicaciones } = useServicios();
  const lectura = usePublicacion(chat.jobId, publicaciones.leerTrabajo);
  if (lectura.tipo === 'cargando') return <p className="text-suave">Cargando…</p>;
  if (lectura.tipo === 'error') return <Aviso tipo="error">{lectura.mensaje}</Aviso>;
  if (!lectura.valor) return <Aviso tipo="error">Este trabajo ya no existe.</Aviso>;
  const { monto, fecha } = chat.oferta ?? lectura.valor;
  return <FormularioOferta chat={chat} inicial={{ monto, fecha }} alCerrar={alCerrar} />;
}
