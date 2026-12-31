import { useSearchParams } from 'react-router';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { SelectorVista } from '../componentes/SelectorVista.tsx';
import type { EstadoRevision, TipoPublicacion } from '../publicaciones/tipos.ts';
import { ListaRevision } from '../revision/ListaRevision.tsx';

interface Vista {
  valor: string;
  texto: string;
  estado: EstadoRevision;
}

const POR_REVISAR: Vista = { valor: 'revision', texto: 'Por revisar', estado: 'PENDING_REVIEW' };
const VISTAS: Vista[] = [
  POR_REVISAR,
  { valor: 'publicadas', texto: 'Publicadas', estado: 'OPEN' },
  { valor: 'rechazadas', texto: 'Rechazadas', estado: 'REJECTED' },
  { valor: 'bajas', texto: 'Dadas de baja', estado: 'TAKEN_DOWN' },
];

/** Panel de administración: decide qué trabajos y oficios se muestran. */
export function PantallaRevision() {
  const [parametros, cambiar] = useSearchParams();
  const tipo: TipoPublicacion = parametros.get('tipo') === 'oficio' ? 'oficio' : 'trabajo';
  const vista = VISTAS.find(({ valor }) => valor === parametros.get('ver')) ?? POR_REVISAR;
  const ir = (cambios: { tipo?: string; ver?: string }) =>
    cambiar({ tipo, ver: vista.valor, ...cambios }, { replace: true });

  return (
    <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
      <h1 className="text-xl font-bold">Publicaciones</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SelectorVista
          etiqueta="Qué publicaciones ver"
          opciones={[
            { valor: 'trabajo', texto: 'Trabajos' },
            { valor: 'oficio', texto: 'Oficios' },
          ]}
          actual={tipo}
          alElegir={(valor) => ir({ tipo: valor })}
        />
        <select
          aria-label="Estado"
          value={vista.valor}
          onChange={(evento) => ir({ ver: evento.target.value })}
          className="min-h-12 flex-1 rounded-lg border border-borde bg-white px-3 text-base"
        >
          {VISTAS.map(({ valor, texto }) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      </div>
      <ListaRevision key={`${tipo} ${vista.valor}`} tipo={tipo} estado={vista.estado} />
    </PaginaSimple>
  );
}
