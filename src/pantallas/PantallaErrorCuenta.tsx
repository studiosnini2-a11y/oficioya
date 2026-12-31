import { Boton } from '../componentes/Boton.tsx';
import { BotonCerrarSesion } from '../componentes/BotonCerrarSesion.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { useSesion } from '../cuentas/contexto.ts';

/** Hay sesión, pero no se pudo leer el perfil (por ejemplo, sin internet). */
export function PantallaErrorCuenta() {
  const { reintentar } = useSesion();
  return (
    <Pagina>
      <main className="m-auto w-full max-w-sm text-center">
        <h1 className="text-2xl font-bold">No pudimos cargar tu cuenta</h1>
        <p className="mt-2 mb-5 text-suave">Revisa tu internet e inténtalo de nuevo.</p>
        <Boton onClick={reintentar}>Reintentar</Boton>
        <BotonCerrarSesion />
      </main>
    </Pagina>
  );
}
