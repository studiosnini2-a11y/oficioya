import { useSearchParams } from 'react-router';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { SelectorVista } from '../componentes/SelectorVista.tsx';
import { formatoFecha } from '../publicaciones/formato.ts';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import type { Reclamo } from '../reclamos/tipos.ts';
import { useServicios } from '../servicios/contexto.ts';

/** Panel de administración: reclamos por resolver y ya resueltos. */
export function PantallaReclamos() {
  const { reclamos } = useServicios();
  const [parametros, cambiar] = useSearchParams();
  const estado = parametros.get('ver') === 'resueltos' ? 'RESOLVED' : 'OPEN';
  const paginas = usePaginas(estado, () => reclamos.listar(estado));
  return (
    <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Reclamos</h1>
        <SelectorVista
          etiqueta="Qué reclamos ver"
          opciones={[
            { valor: 'OPEN', texto: 'Por resolver' },
            { valor: 'RESOLVED', texto: 'Resueltos' },
          ]}
          actual={estado}
          alElegir={(valor) =>
            cambiar(valor === 'RESOLVED' ? { ver: 'resueltos' } : {}, { replace: true })
          }
        />
      </div>
      <ListaPublicaciones
        paginas={paginas}
        vacio={
          estado === 'OPEN'
            ? { titulo: 'No hay reclamos por resolver', detalle: 'Los nuevos aparecerán aquí.' }
            : { titulo: 'Aún no hay reclamos resueltos', detalle: 'Quedan guardados al resolverlos.' }
        }
      >
        {(reclamo) => <Fila reclamo={reclamo} />}
      </ListaPublicaciones>
    </PaginaSimple>
  );
}

function Fila({ reclamo }: { reclamo: Reclamo }) {
  const { id, titulo, motivo, clientNombre, workerNombre, creadoEn, estado } = reclamo;
  return (
    <article
      aria-label={titulo}
      className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-4"
    >
      <div>
        <h2 className="text-lg font-semibold wrap-anywhere">{titulo}</h2>
        <p className="font-medium text-error">{motivo}</p>
        <p className="text-suave wrap-anywhere">
          {clientNombre} y {workerNombre}
        </p>
        <p className="text-sm text-suave">{formatoFecha(creadoEn)}</p>
      </div>
      <EnlaceBoton
        variante="secundario"
        to={`/administracion/reclamos/${id}`}
        aria-label={`Ver reclamo de ${titulo}`}
      >
        {estado === 'OPEN' ? 'Revisar' : 'Ver'}
      </EnlaceBoton>
    </article>
  );
}
