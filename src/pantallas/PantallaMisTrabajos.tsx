import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PideCuenta } from '../componentes/PideCuenta.tsx';
import { useAvisoDeNavegacion } from '../componentes/useAvisoDeNavegacion.ts';
import { useSesion } from '../cuentas/contexto.ts';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { TarjetaTrabajo } from '../publicaciones/TarjetaTrabajo.tsx';
import type { Trabajo } from '../publicaciones/tipos.ts';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { useServicios } from '../servicios/contexto.ts';

export function PantallaMisTrabajos() {
  const { estado } = useSesion();
  return (
    <>
      <h1 className="text-xl font-bold">Mis trabajos</h1>
      {estado.tipo === 'activa' ? (
        <MisTrabajos key={estado.usuario.uid} uid={estado.usuario.uid} />
      ) : (
        <PideCuenta para="publicar trabajos" />
      )}
    </>
  );
}

function MisTrabajos({ uid }: { uid: string }) {
  const { publicaciones } = useServicios();
  const paginas = usePaginas(uid, () => publicaciones.misTrabajos(uid));
  const [porCancelar, setPorCancelar] = useState<Trabajo | null>(null);
  const [cancelado, setCancelado] = useState(false);
  const [ahora] = useState(() => Date.now());
  const avisoAnterior = useAvisoDeNavegacion();
  const aviso = cancelado ? 'Trabajo cancelado.' : avisoAnterior;

  return (
    <>
      <div className="mt-3 flex flex-col gap-3">
        <EnlaceBoton to="/contratar/trabajos/nuevo">
          <Plus aria-hidden className="size-5" />
          Publicar trabajo
        </EnlaceBoton>
        {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      </div>
      <ListaPublicaciones
        paginas={paginas}
        vacio={{
          titulo: 'Aún no publicas trabajos',
          detalle: 'Cuenta qué necesitas y los trabajadores podrán verlo.',
        }}
      >
        {(trabajo) => {
          const abierto = trabajo.status === 'OPEN';
          const vencido = abierto && trabajo.fecha !== null && trabajo.fecha.getTime() <= ahora;
          return (
            <TarjetaTrabajo
              trabajo={trabajo}
              etiquetas={[
                abierto ? 'Publicado' : 'Cancelado',
                ...(vencido ? ['Fecha pasada: ya no se muestra'] : []),
              ]}
              acciones={
                abierto && (
                  <>
                    <EnlaceBoton
                      variante="secundario"
                      to={`/contratar/trabajos/${trabajo.id}/editar`}
                      aria-label={`Editar ${trabajo.titulo}`}
                    >
                      Editar
                    </EnlaceBoton>
                    <Boton
                      variante="secundario"
                      aria-label={`Cancelar ${trabajo.titulo}`}
                      onClick={() => setPorCancelar(trabajo)}
                    >
                      Cancelar
                    </Boton>
                  </>
                )
              }
            />
          );
        }}
      </ListaPublicaciones>
      {porCancelar && (
        <Confirmacion
          titulo="¿Cancelar este trabajo?"
          detalle={`"${porCancelar.titulo}" dejará de verse en Ofertas. No se puede deshacer.`}
          textoConfirmar="Sí, cancelar trabajo"
          accion={() => publicaciones.cancelarTrabajo(porCancelar.id)}
          alTerminar={() => {
            setPorCancelar(null);
            setCancelado(true);
            paginas.recargar();
          }}
          alCerrar={() => setPorCancelar(null)}
        />
      )}
    </>
  );
}
