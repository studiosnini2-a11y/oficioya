import { Outlet } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { PantallaNoEncontrada } from '../pantallas/PantallaNoEncontrada.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

/**
 * Evita mostrar el panel a quien no administra. No es lo que protege los
 * datos: eso lo hacen las reglas y el servidor.
 */
export function SoloAdministracion() {
  const { estado } = useSesion();
  if (estado.tipo !== 'activa') return null;
  return <Revision key={estado.usuario.uid} uid={estado.usuario.uid} />;
}

function Revision({ uid }: { uid: string }) {
  const { reclamos } = useServicios();
  const lectura = usePublicacion(uid, reclamos.esAdministracion);
  if (lectura.tipo === 'lista') return lectura.valor ? <Outlet /> : <PantallaNoEncontrada />;
  return (
    <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
      {lectura.tipo === 'cargando' ? (
        <p className="text-suave">Cargando…</p>
      ) : (
        <Aviso tipo="error">{lectura.mensaje}</Aviso>
      )}
    </PaginaSimple>
  );
}
