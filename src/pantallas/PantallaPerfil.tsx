import {
  ClipboardCheck,
  LogIn,
  Scale,
  ScanFace,
  Settings,
  ShieldCheck,
  Star,
  User,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router';
import { BotonCerrarSesion } from '../componentes/BotonCerrarSesion.tsx';
import { FilaMenu } from '../componentes/FilaMenu.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { Avatar } from '../fotos/Avatar.tsx';
import { InsigniaVerificada } from '../identidad/InsigniaVerificada.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

const LISTA =
  'mt-4 divide-y divide-borde overflow-hidden rounded-xl border border-borde bg-white';

export function PantallaPerfil() {
  const { estado } = useSesion();
  const activa = estado.tipo === 'activa' ? estado : null;

  return (
    <PaginaSimple volverA="/" etiquetaVolver="Inicio">
      <h1 className="text-xl font-bold">Mi cuenta</h1>
      {activa ? (
        <>
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-borde bg-white p-4">
            <Avatar
              uid={activa.usuario.uid}
              nombre={activa.perfil.nombre}
              foto={activa.perfil.foto}
              className="size-14 bg-marca text-xl text-white"
            />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{activa.perfil.nombre}</p>
              <p className="text-suave">{activa.perfil.comuna}</p>
              <p className="truncate text-sm text-suave">{activa.usuario.correo}</p>
              {activa.perfil.verificada && <InsigniaVerificada />}
            </div>
          </div>
          <ul className={LISTA}>
            <FilaMenu a="/perfil/datos" icono={User} etiqueta="Datos personales" />
            <FilaMenu
              a={`/personas/${activa.usuario.uid}`}
              desde="/perfil"
              icono={Star}
              etiqueta="Mis calificaciones"
            />
            <FilaMenu a="/perfil/oficios" icono={Wrench} etiqueta="Mis oficios" />
            <FilaMenu
              a="/perfil/identidad"
              icono={ShieldCheck}
              etiqueta="Verificación de identidad"
            />
            <FilaMenu a="/perfil/configuracion" icono={Settings} etiqueta="Configuración" />
            <FilaAdministracion uid={activa.usuario.uid} />
          </ul>
        </>
      ) : (
        <>
          <p className="mt-1 text-suave">Estás mirando como invitado.</p>
          <ul className={LISTA}>
            <FilaMenu a="/ingresar" icono={LogIn} etiqueta="Iniciar sesión" />
            <FilaMenu a="/registro" icono={UserPlus} etiqueta="Crear cuenta" />
          </ul>
        </>
      )}
      <Link
        to="/"
        className="mt-4 flex min-h-12 items-center justify-center rounded-lg border border-borde bg-white font-medium active:bg-panel"
      >
        Cambiar de modo
      </Link>
      {activa && <BotonCerrarSesion />}
    </PaginaSimple>
  );
}

/** Solo aparece para quien administra. Si no se pudo saber, no se muestra. */
function FilaAdministracion({ uid }: { uid: string }) {
  const { reclamos } = useServicios();
  const lectura = usePublicacion(uid, reclamos.esAdministracion);
  if (lectura.tipo !== 'lista' || !lectura.valor) return null;
  return (
    <>
      <FilaMenu
        a="/administracion/publicaciones"
        icono={ClipboardCheck}
        etiqueta="Administración: publicaciones"
      />
      <FilaMenu
        a="/administracion/identidades"
        icono={ScanFace}
        etiqueta="Administración: identidades"
      />
      <FilaMenu
        a="/administracion/reclamos"
        icono={Scale}
        etiqueta="Administración: reclamos"
      />
    </>
  );
}
