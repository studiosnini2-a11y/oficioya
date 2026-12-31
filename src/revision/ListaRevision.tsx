import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { NOMBRE_ESTADO } from '../publicaciones/estados.ts';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { TarjetaOficio } from '../publicaciones/TarjetaOficio.tsx';
import { TarjetaTrabajo } from '../publicaciones/TarjetaTrabajo.tsx';
import type {
  EstadoRevision,
  Oficio,
  Pagina,
  TipoPublicacion,
  Trabajo,
} from '../publicaciones/tipos.ts';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { useServicios } from '../servicios/contexto.ts';
import { DialogoMotivo } from './DialogoMotivo.tsx';

type Publicacion = Trabajo | Oficio;
interface Pregunta {
  decision: 'rechazar' | 'darDeBaja';
  publicacion: Publicacion;
}

interface Props {
  tipo: TipoPublicacion;
  estado: EstadoRevision;
}

const VACIO = {
  PENDING_REVIEW: { titulo: 'No hay nada por revisar', detalle: 'Lo nuevo aparecerá aquí.' },
  OPEN: { titulo: 'No hay nada publicado', detalle: 'Aquí verás lo que apruebes.' },
  REJECTED: { titulo: 'No hay rechazos', detalle: 'Aquí verás lo que rechaces.' },
  TAKEN_DOWN: { titulo: 'No hay bajas', detalle: 'Aquí verás lo que des de baja.' },
};

const HECHO = {
  aprobar: 'Aprobada: ya está publicada.',
  rechazar: 'Rechazada. Quien la publicó verá el motivo.',
  darDeBaja: 'Dada de baja. Quien la publicó verá el motivo.',
};

/** Las publicaciones en un estado, completas, con lo que se puede decidir. */
export function ListaRevision({ tipo, estado }: Props) {
  const { publicaciones } = useServicios();
  const paginas = usePaginas<Publicacion>(
    `${tipo} ${estado}`,
    (): Promise<Pagina<Publicacion>> =>
      tipo === 'trabajo'
        ? publicaciones.trabajosPorEstado(estado)
        : publicaciones.oficiosPorEstado(estado),
  );
  const { enviando, error, enviar } = useEnvio();
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);

  async function aprobar({ id, actualizadoEn }: Publicacion) {
    setHecho(null);
    const listo = await enviar(() =>
      publicaciones.revisar(tipo, id, { decision: 'aprobar', leida: actualizadoEn }),
    );
    if (listo) setHecho(HECHO.aprobar);
    // También si falló: puede que la publicación haya cambiado.
    paginas.recargar();
  }

  const acciones = (publicacion: Publicacion) => {
    const preguntar = (decision: Pregunta['decision']) => () => {
      setHecho(null);
      setPregunta({ decision, publicacion });
    };
    if (estado === 'TAKEN_DOWN') return null;
    if (estado !== 'PENDING_REVIEW') {
      return (
        <Boton
          variante="secundario"
          aria-label={`Dar de baja ${publicacion.titulo}`}
          onClick={preguntar('darDeBaja')}
        >
          Dar de baja
        </Boton>
      );
    }
    return (
      <>
        <Boton
          disabled={enviando}
          aria-label={`Aprobar ${publicacion.titulo}`}
          onClick={() => aprobar(publicacion)}
        >
          Aprobar
        </Boton>
        <Boton
          variante="secundario"
          disabled={enviando}
          aria-label={`Rechazar ${publicacion.titulo}`}
          onClick={preguntar('rechazar')}
        >
          Rechazar
        </Boton>
      </>
    );
  };

  return (
    <>
      {(hecho || error) && (
        <div className="mt-3">
          <Aviso tipo={error ? 'error' : 'exito'}>{error ?? hecho}</Aviso>
        </div>
      )}
      <ListaPublicaciones paginas={paginas} vacio={VACIO[estado]}>
        {(publicacion) => {
          const comunes = {
            mostrarAutor: true,
            etiquetas: [NOMBRE_ESTADO[publicacion.status]],
            acciones: acciones(publicacion),
          };
          return 'clientId' in publicacion ? (
            <TarjetaTrabajo trabajo={publicacion} {...comunes} />
          ) : (
            <TarjetaOficio oficio={publicacion} {...comunes} />
          );
        }}
      </ListaPublicaciones>
      {pregunta && (
        <DialogoMotivo
          decision={pregunta.decision}
          titulo={pregunta.publicacion.titulo}
          enviar={(motivo) => {
            const { id, actualizadoEn: leida } = pregunta.publicacion;
            return publicaciones.revisar(
              tipo,
              id,
              pregunta.decision === 'rechazar'
                ? { decision: 'rechazar', leida, motivo }
                : { decision: 'darDeBaja', motivo },
            );
          }}
          alTerminar={() => {
            setHecho(HECHO[pregunta.decision]);
            setPregunta(null);
            paginas.recargar();
          }}
          alCerrar={() => {
            setPregunta(null);
            paginas.recargar();
          }}
        />
      )}
    </>
  );
}
