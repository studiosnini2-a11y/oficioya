import { useSearchParams } from 'react-router';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { SelectorVista } from '../componentes/SelectorVista.tsx';
import { ListaIdentidades } from '../identidad/ListaIdentidades.tsx';
import type { EstadoIdentidad } from '../identidad/tipos.ts';

const VISTAS: { valor: EstadoIdentidad; texto: string }[] = [
  { valor: 'PENDING', texto: 'Por revisar' },
  { valor: 'APPROVED', texto: 'Verificadas' },
  { valor: 'REJECTED', texto: 'Rechazadas' },
];

/** Panel de administración: decide quién queda verificado. */
export function PantallaIdentidades() {
  const [parametros, cambiar] = useSearchParams();
  const estado = VISTAS.find(({ valor }) => valor === parametros.get('ver'))?.valor ?? 'PENDING';
  return (
    <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
      <h1 className="text-xl font-bold">Identidades</h1>
      <div className="mt-3 flex">
        <SelectorVista
          etiqueta="Qué identidades ver"
          opciones={VISTAS}
          actual={estado}
          alElegir={(valor) => cambiar({ ver: valor }, { replace: true })}
        />
      </div>
      <ListaIdentidades key={estado} estado={estado} />
    </PaginaSimple>
  );
}
