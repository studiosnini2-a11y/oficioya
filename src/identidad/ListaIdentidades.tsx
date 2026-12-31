import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { useServicios } from '../servicios/contexto.ts';
import { DialogoRechazo } from './DialogoRechazo.tsx';
import { mostrarRut } from './rut.ts';
import { TarjetaIdentidad } from './TarjetaIdentidad.tsx';
import type { DecisionIdentidad, EstadoIdentidad, Identidad } from './tipos.ts';

const VACIO = {
  PENDING: { titulo: 'No hay identidades por revisar', detalle: 'Las nuevas aparecerán aquí.' },
  APPROVED: { titulo: 'Nadie está verificado', detalle: 'Aquí verás a quienes apruebes.' },
  REJECTED: { titulo: 'No hay rechazos', detalle: 'Aquí verás lo que rechaces.' },
};

interface Pregunta {
  decision: DecisionIdentidad['decision'];
  identidad: Identidad;
}

/** Las identidades en un estado, con lo que se puede decidir. */
export function ListaIdentidades({ estado }: { estado: EstadoIdentidad }) {
  const { identidad: servicio } = useServicios();
  const paginas = usePaginas(estado, () => servicio.listar(estado));
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  const preguntar = (decision: Pregunta['decision'], identidad: Identidad) => () => {
    setHecho(null);
    setPregunta({ decision, identidad });
  };
  // También si se vuelve atrás: puede que los documentos hayan cambiado.
  const cerrar = () => {
    setPregunta(null);
    paginas.recargar();
  };
  const terminar = (mensaje: string) => () => {
    setHecho(mensaje);
    cerrar();
  };

  const acciones = (identidad: Identidad) => {
    const { nombre } = identidad;
    if (estado === 'REJECTED') return null;
    if (estado === 'APPROVED') {
      return (
        <Boton
          variante="secundario"
          aria-label={`Quitar verificación a ${nombre}`}
          onClick={preguntar('rechazar', identidad)}
        >
          Quitar verificación
        </Boton>
      );
    }
    return (
      <>
        <Boton aria-label={`Aprobar a ${nombre}`} onClick={preguntar('aprobar', identidad)}>
          Aprobar
        </Boton>
        <Boton
          variante="secundario"
          aria-label={`Rechazar a ${nombre}`}
          onClick={preguntar('rechazar', identidad)}
        >
          Rechazar
        </Boton>
      </>
    );
  };

  return (
    <>
      {hecho && (
        <div className="mt-3">
          <Aviso tipo="exito">{hecho}</Aviso>
        </div>
      )}
      <ListaPublicaciones paginas={paginas} vacio={VACIO[estado]}>
        {(identidad) => <TarjetaIdentidad identidad={identidad} acciones={acciones(identidad)} />}
      </ListaPublicaciones>
      {pregunta?.decision === 'aprobar' && (
        <Confirmacion
          titulo={`¿Aprobar a ${pregunta.identidad.nombre}?`}
          detalle={`Confirma que el carnet está vigente, que dice "${pregunta.identidad.nombre}" y RUT ${mostrarRut(pregunta.identidad.rut)}, y que la selfie es de la misma persona. Las fotos se borrarán.`}
          textoConfirmar="Sí, aprobar"
          variante="principal"
          accion={() => servicio.revisar(pregunta.identidad, { decision: 'aprobar' })}
          alTerminar={terminar('Aprobada: ya puede publicar, postular y contratar.')}
          alCerrar={cerrar}
        />
      )}
      {pregunta?.decision === 'rechazar' && (
        <DialogoRechazo
          identidad={pregunta.identidad}
          enviar={(motivo) => servicio.revisar(pregunta.identidad, { decision: 'rechazar', motivo })}
          alTerminar={terminar(
            estado === 'APPROVED'
              ? 'Verificación quitada. La persona verá el motivo.'
              : 'Rechazada. La persona verá el motivo.',
          )}
          alCerrar={cerrar}
        />
      )}
    </>
  );
}
