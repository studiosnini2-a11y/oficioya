import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { FormularioPerfil } from '../cuentas/FormularioPerfil.tsx';
import { EditorFotoPerfil } from '../fotos/EditorFotoPerfil.tsx';

export function PantallaDatos() {
  const { estado } = useSesion();
  if (estado.tipo !== 'activa') return null;
  return (
    <PaginaSimple volverA="/perfil" etiquetaVolver="Mi cuenta">
      <h1 className="text-xl font-bold">Datos personales</h1>
      <EditorFotoPerfil />
      <FormularioPerfil
        key={estado.usuario.uid}
        inicial={estado.perfil}
        nombreFijo={estado.perfil.verificada}
        textoBoton="Guardar cambios"
      />
    </PaginaSimple>
  );
}
