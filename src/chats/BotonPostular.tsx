import { useLocation, useNavigate } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import type { Trabajo } from '../publicaciones/tipos.ts';
import { useServicios } from '../servicios/contexto.ts';
import { useMisChats } from './contexto.ts';

/** Postula, o abre el chat si ya se postuló. No aparece en el trabajo propio. */
export function BotonPostular({ trabajo }: { trabajo: Trabajo }) {
  const { chats } = useServicios();
  const { estado: sesion } = useSesion();
  const { estado } = useMisChats();
  const { enviando, error, enviar } = useEnvio();
  const { pathname, search } = useLocation();
  const navegar = useNavigate();

  if (sesion.tipo !== 'activa') {
    return (
      <EnlaceBoton to="/ingresar" state={{ volverA: pathname + search }}>
        Inicia sesión para postular
      </EnlaceBoton>
    );
  }
  const { uid } = sesion.usuario;
  if (trabajo.clientId === uid) return null;

  const chat =
    estado.tipo === 'lista'
      ? estado.datos.find(({ jobId, workerId }) => jobId === trabajo.id && workerId === uid)
      : undefined;
  if (chat && chat.postulacion !== 'WITHDRAWN') {
    return (
      <EnlaceBoton
        variante="secundario"
        to={`/chats/${chat.id}`}
        aria-label={`Postulado · Abrir chat de ${trabajo.titulo}`}
      >
        Postulado · Abrir chat
      </EnlaceBoton>
    );
  }

  if (!sesion.perfil.verificada) {
    return (
      <EnlaceBoton
        to="/perfil/identidad"
        state={{ desde: pathname + search }}
        aria-label={`Verifica tu identidad para postular: ${trabajo.titulo}`}
      >
        Verifica tu identidad para postular
      </EnlaceBoton>
    );
  }

  const texto = chat ? 'Volver a postular' : 'Postular y chatear';
  return (
    <div className="flex flex-1 flex-col gap-2">
      <Boton
        disabled={enviando}
        aria-label={`${texto}: ${trabajo.titulo}`}
        onClick={() =>
          enviar(async () => {
            await navegar(`/chats/${await chats.postular(trabajo.id)}`);
          })
        }
      >
        {enviando ? 'Postulando…' : texto}
      </Boton>
      {error && <Aviso tipo="error">{error}</Aviso>}
    </div>
  );
}
