import { LogIn, Settings, ShieldCheck, User, UserPlus, Wrench } from 'lucide-react';
import { Link } from 'react-router';
import { BotonCerrarSesion } from '../componentes/BotonCerrarSesion.tsx';
import { FilaMenu } from '../componentes/FilaMenu.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { Avatar } from '../fotos/Avatar.tsx';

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
            </div>
          </div>
          <ul className={LISTA}>
            <FilaMenu a="/perfil/datos" icono={User} etiqueta="Datos personales" />
            <FilaMenu a="/perfil/oficios" icono={Wrench} etiqueta="Mis oficios" />
            <FilaMenu
              a="/perfil/identidad"
              icono={ShieldCheck}
              etiqueta="Verificación de identidad"
            />
            <FilaMenu a="/perfil/configuracion" icono={Settings} etiqueta="Configuración" />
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
