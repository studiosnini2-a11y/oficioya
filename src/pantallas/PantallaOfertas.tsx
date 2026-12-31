import { useState } from 'react';
import { BotonPostular } from '../chats/BotonPostular.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { Filtros } from '../publicaciones/Filtros.tsx';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { TarjetaTrabajo } from '../publicaciones/TarjetaTrabajo.tsx';
import { useFiltro } from '../publicaciones/useFiltro.ts';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { useServicios } from '../servicios/contexto.ts';

export function PantallaOfertas() {
  const { publicaciones } = useServicios();
  const { estado } = useSesion();
  const { filtro, cambiar, clave } = useFiltro();
  const paginas = usePaginas(clave, () => publicaciones.buscarTrabajos(filtro));
  const [ahora] = useState(() => Date.now());
  const uid = estado.tipo === 'activa' ? estado.usuario.uid : null;

  return (
    <>
      <h1 className="text-xl font-bold">Ofertas</h1>
      <Filtros filtro={filtro} alCambiar={cambiar} />
      <ListaPublicaciones
        paginas={paginas}
        mostrar={({ fecha }) => !fecha || fecha.getTime() > ahora}
        vacio={{
          titulo: 'No hay trabajos publicados',
          detalle: 'Prueba con otro oficio u otra comuna, o vuelve más tarde.',
        }}
      >
        {(trabajo) => (
          <TarjetaTrabajo
            trabajo={trabajo}
            mostrarAutor
            esPropia={trabajo.clientId === uid}
            acciones={trabajo.clientId !== uid && <BotonPostular trabajo={trabajo} />}
          />
        )}
      </ListaPublicaciones>
    </>
  );
}
