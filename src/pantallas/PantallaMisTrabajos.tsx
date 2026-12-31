import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useMisChats } from '../chats/contexto.ts';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PideCuenta } from '../componentes/PideCuenta.tsx';
import { useAvisoDeNavegacion } from '../componentes/useAvisoDeNavegacion.ts';
import { useSesion } from '../cuentas/contexto.ts';
import { NOMBRE_ESTADO } from '../publicaciones/estados.ts';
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
                NOMBRE_ESTADO[trabajo.status],
                ...(vencido ? ['Fecha pasada: ya no se muestra'] : []),
              ]}
              acciones={<Acciones trabajo={trabajo} alCancelar={() => setPorCancelar(trabajo)} />}
            />
          );
        }}
      </ListaPublicaciones>
      {porCancelar && (
        <Confirmacion
          titulo="¿Cancelar este trabajo?"
          detalle={
            porCancelar.status === 'DIRECT_OFFER'
              ? `Avisaremos a la persona que ibas a contratar para "${porCancelar.titulo}" y el chat se cerrará. No se puede deshacer.`
              : `"${porCancelar.titulo}" dejará de verse en Ofertas. Avisaremos a quienes postularon y sus chats se cerrarán. No se puede deshacer.`
          }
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

interface PropsAcciones {
  trabajo: Trabajo;
  alCancelar: () => void;
}

function Acciones({ trabajo, alCancelar }: PropsAcciones) {
  const { id, titulo, status, workerId } = trabajo;
  const abrirChat = workerId && (
    <EnlaceBoton to={`/chats/${id}_${workerId}`} aria-label={`Abrir chat de ${titulo}`}>
      Abrir chat
    </EnlaceBoton>
  );
  const cancelar = (
    <Boton variante="secundario" aria-label={`Cancelar ${titulo}`} onClick={alCancelar}>
      Cancelar
    </Boton>
  );
  if (status === 'OPEN') {
    return (
      <div className="flex flex-1 flex-col gap-2">
        <VerPostulantes trabajo={trabajo} />
        <div className="flex gap-2">
          <EnlaceBoton
            variante="secundario"
            to={`/contratar/trabajos/${id}/editar`}
            aria-label={`Editar ${titulo}`}
          >
            Editar
          </EnlaceBoton>
          {cancelar}
        </div>
      </div>
    );
  }
  return (
    <>
      {abrirChat}
      {status === 'DIRECT_OFFER' && cancelar}
    </>
  );
}

/** Lleva a los chats de quienes postularon. No aparece si aún no hay. */
function VerPostulantes({ trabajo }: { trabajo: Trabajo }) {
  const { estado, hayMas } = useMisChats();
  if (estado.tipo !== 'lista') return null;
  const cantidad = estado.datos.filter(
    ({ jobId, clientId, postulacion }) =>
      jobId === trabajo.id && clientId === trabajo.clientId && postulacion === 'APPLIED',
  ).length;
  if (cantidad === 0) return null;
  return (
    <EnlaceBoton
      to="/contratar/chats?vista=trabajo"
      aria-label={`Ver postulantes de ${trabajo.titulo}`}
    >
      {/* Si faltan chats por cargar, la cuenta podría quedar corta. */}
      Ver postulantes{!hayMas && ` (${cantidad})`}
    </EnlaceBoton>
  );
}
