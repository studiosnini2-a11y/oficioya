import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { Filtros } from '../publicaciones/Filtros.tsx';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { TarjetaOficio } from '../publicaciones/TarjetaOficio.tsx';
import { useFiltro } from '../publicaciones/useFiltro.ts';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { useServicios } from '../servicios/contexto.ts';

export function PantallaBuscar() {
  const { publicaciones } = useServicios();
  const { estado } = useSesion();
  const { filtro, cambiar, clave } = useFiltro();
  const paginas = usePaginas(clave, () => publicaciones.buscarOficios(filtro));
  const uid = estado.tipo === 'activa' ? estado.usuario.uid : null;

  return (
    <>
      <h1 className="text-xl font-bold">Buscar trabajadores</h1>
      <Filtros filtro={filtro} alCambiar={cambiar} />
      <ListaPublicaciones
        paginas={paginas}
        vacio={{
          titulo: 'No hay trabajadores publicados',
          detalle: 'Prueba con otro oficio u otra comuna, o vuelve más tarde.',
        }}
      >
        {(oficio) => (
          <TarjetaOficio
            oficio={oficio}
            mostrarAutor
            esPropia={oficio.workerId === uid}
            acciones={
              oficio.workerId !== uid && (
                <EnlaceBoton
                  to={`/contratar/directo/${oficio.id}`}
                  aria-label={`Contratar a ${oficio.nombre}: ${oficio.titulo}`}
                >
                  Contratar
                </EnlaceBoton>
              )
            }
          />
        )}
      </ListaPublicaciones>
    </>
  );
}
