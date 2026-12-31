import { House, Wrench } from 'lucide-react';
import { Navigate } from 'react-router';
import { useChatsSinLeer } from '../chats/contexto.ts';
import { AvisoInvitado } from '../componentes/AvisoInvitado.tsx';
import { Encabezado } from '../componentes/Encabezado.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { TarjetaModo } from '../componentes/TarjetaModo.tsx';
import { useSesion } from '../cuentas/contexto.ts';

export function PantallaInicio() {
  const { estado, eligioMirar } = useSesion();
  const comoTrabajador = useChatsSinLeer('trabajador');
  const comoEmpleador = useChatsSinLeer('empleador');
  if (estado.tipo === 'invitado' && !eligioMirar) return <Navigate to="/ingresar" replace />;

  return (
    <Pagina>
      <Encabezado />
      <AvisoInvitado />
      <main className="py-6">
        <h1 className="text-2xl font-bold">¿Qué quieres hacer hoy?</h1>
        <p className="mt-1 text-suave">Para cambiar de modo, vuelve a esta pantalla.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <TarjetaModo
            a="/trabajar"
            icono={Wrench}
            colorIcono="text-marca"
            titulo="Modo trabajar"
            descripcion="Postula a trabajos y chatea con quien los publica."
            chatsSinLeer={comoTrabajador}
          />
          <TarjetaModo
            a="/contratar"
            icono={House}
            colorIcono="text-exito"
            titulo="Modo contratar"
            descripcion="Publica trabajos y encuentra a quien los haga."
            chatsSinLeer={comoEmpleador}
          />
        </div>
      </main>
    </Pagina>
  );
}
