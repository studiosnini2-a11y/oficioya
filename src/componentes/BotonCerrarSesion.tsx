import { useSesion } from '../cuentas/contexto.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { Aviso } from './Aviso.tsx';
import { Boton } from './Boton.tsx';

export function BotonCerrarSesion() {
  const { cerrarSesion } = useSesion();
  const { enviando, error, enviar } = useEnvio();
  return (
    <div className="mt-3 flex flex-col gap-3">
      <Boton variante="secundario" disabled={enviando} onClick={() => enviar(cerrarSesion)}>
        Cerrar sesión
      </Boton>
      {error && <Aviso tipo="error">{error}</Aviso>}
    </div>
  );
}
