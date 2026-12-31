import { Navigate } from 'react-router';
import { BotonCerrarSesion } from '../componentes/BotonCerrarSesion.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { FormularioPerfil } from '../cuentas/FormularioPerfil.tsx';

export function PantallaCompletarPerfil() {
  const { estado } = useSesion();
  if (estado.tipo !== 'sinPerfil') return <Navigate to="/" replace />;
  return (
    <Pagina>
      <main className="py-6">
        <h1 className="text-2xl font-bold">Completa tu perfil</h1>
        <p className="mt-1 text-suave">Es el último paso para usar tu cuenta.</p>
        <FormularioPerfil
          inicial={{ nombre: estado.usuario.nombreSugerido ?? '', comuna: '', telefono: null }}
          textoBoton="Guardar y entrar"
        />
        <BotonCerrarSesion />
      </main>
    </Pagina>
  );
}
