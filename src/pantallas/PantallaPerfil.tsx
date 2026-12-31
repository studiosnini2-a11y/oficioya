import { LogIn, Settings, ShieldCheck, User, Wrench } from 'lucide-react';
import { Link } from 'react-router';
import { FilaMenu } from '../componentes/FilaMenu.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';

export function PantallaPerfil() {
  return (
    <PaginaSimple volverA="/" etiquetaVolver="Inicio">
      <h1 className="text-xl font-bold">Mi cuenta</h1>
      <ul className="mt-4 divide-y divide-borde overflow-hidden rounded-xl border border-borde bg-white">
        <FilaMenu a="/ingresar" icono={LogIn} etiqueta="Iniciar sesión" />
        <FilaMenu a="/perfil/datos" icono={User} etiqueta="Datos personales" />
        <FilaMenu a="/perfil/oficios" icono={Wrench} etiqueta="Mis oficios" />
        <FilaMenu a="/perfil/identidad" icono={ShieldCheck} etiqueta="Verificación de identidad" />
        <FilaMenu a="/perfil/configuracion" icono={Settings} etiqueta="Configuración" />
      </ul>
      <Link
        to="/"
        className="mt-4 flex min-h-12 items-center justify-center rounded-lg border border-borde bg-white font-medium active:bg-panel"
      >
        Cambiar de modo
      </Link>
    </PaginaSimple>
  );
}
