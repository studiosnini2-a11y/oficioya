import { Iniciales } from '../componentes/Iniciales.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { carpetaPerfil } from './rutas.ts';
import { useUrlFoto } from './useUrlFoto.ts';

interface Props {
  uid: string;
  nombre: string;
  foto: string | null;
  className: string;
}

/** Foto de perfil o, si no hay, las iniciales. Los invitados ven solo iniciales. */
export function Avatar({ uid, nombre, foto, className }: Props) {
  const { estado } = useSesion();
  const visible = foto !== null && estado.tipo === 'activa';
  const direccion = useUrlFoto(visible ? `${carpetaPerfil(uid)}/${foto}` : null);
  if (direccion.tipo !== 'lista') return <Iniciales nombre={nombre} className={className} />;
  return (
    <img
      src={direccion.url}
      alt=""
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  );
}
