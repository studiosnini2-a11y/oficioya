import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { TarjetaTrabajo } from '../publicaciones/TarjetaTrabajo.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

export function VerPublicacion({ trabajoId, titulo }: { trabajoId: string; titulo: string }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <Boton
        variante="secundario"
        aria-label={`Ver publicación de ${titulo}`}
        onClick={() => setAbierta(true)}
      >
        Ver publicación
      </Boton>
      {abierta && (
        <Dialogo titulo="Publicación" alCerrar={() => setAbierta(false)}>
          <Contenido trabajoId={trabajoId} />
          <Boton variante="secundario" onClick={() => setAbierta(false)}>
            Cerrar
          </Boton>
        </Dialogo>
      )}
    </>
  );
}

function Contenido({ trabajoId }: { trabajoId: string }) {
  const { publicaciones } = useServicios();
  const lectura = usePublicacion(trabajoId, publicaciones.leerTrabajo);
  if (lectura.tipo === 'cargando') return <p className="text-suave">Cargando…</p>;
  if (lectura.tipo === 'error') return <Aviso tipo="error">{lectura.mensaje}</Aviso>;
  if (!lectura.valor) return <Aviso tipo="error">Esta publicación no está disponible.</Aviso>;
  return <TarjetaTrabajo trabajo={lectura.valor} mostrarAutor />;
}
