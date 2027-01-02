import { ShieldAlert } from 'lucide-react';
import { Outlet, useLocation } from 'react-router';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';

function volverDesde(ruta: string) {
  if (ruta.startsWith('/trabajar/')) return '/trabajar/oficio';
  return ruta.startsWith('/contratar/directo/') ? '/contratar/buscar' : '/contratar/trabajos';
}

/**
 * Para publicar y contratar. Solo decide qué se muestra: quien lo exige son las
 * reglas y el servidor.
 */
export function RequiereIdentidad() {
  const { estado } = useSesion();
  const { pathname } = useLocation();
  if (estado.tipo !== 'activa') return null;
  if (estado.perfil.verificada) return <Outlet />;
  return (
    <PaginaSimple volverA={volverDesde(pathname)} etiquetaVolver="Volver">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 py-6 text-center">
        <ShieldAlert aria-hidden className="size-10 text-marca" />
        <h1 className="text-xl font-bold">Primero verifica tu identidad</h1>
        <p className="text-suave">
          La pedimos a todos antes de publicar, postular o contratar, para evitar estafas.
        </p>
        <EnlaceBoton to="/perfil/identidad" state={{ desde: pathname }}>
          Verificar mi identidad
        </EnlaceBoton>
      </div>
    </PaginaSimple>
  );
}
