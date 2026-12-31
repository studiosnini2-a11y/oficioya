import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { achicarFoto } from './achicar.ts';
import { Avatar } from './Avatar.tsx';
import { BotonElegirFotos } from './BotonElegirFotos.tsx';

/** La foto se guarda apenas se elige, sin tocar el resto del formulario. */
export function EditorFotoPerfil() {
  const { estado, cambiarFoto } = useSesion();
  const { enviando, error, enviar } = useEnvio();
  if (estado.tipo !== 'activa') return null;
  const { usuario, perfil } = estado;

  return (
    <section
      aria-label="Foto de perfil"
      className="mt-4 flex flex-col gap-3 rounded-xl border border-borde bg-white p-4"
    >
      <div className="flex items-center gap-4">
        <Avatar
          uid={usuario.uid}
          nombre={perfil.nombre}
          foto={perfil.foto}
          className="size-20 bg-marca text-2xl text-white"
        />
        <div className="flex flex-1 flex-col gap-2">
          <BotonElegirFotos
            etiqueta={enviando ? 'Guardando…' : perfil.foto ? 'Cambiar foto' : 'Agregar foto'}
            desactivado={enviando}
            alElegir={([archivo]) => {
              if (archivo) void enviar(async () => cambiarFoto(await achicarFoto(archivo)));
            }}
          />
          {perfil.foto && (
            <Boton
              variante="secundario"
              disabled={enviando}
              onClick={() => enviar(() => cambiarFoto(null))}
            >
              Quitar foto
            </Boton>
          )}
        </div>
      </div>
      <p className="text-sm text-suave">Es opcional. La ven las personas con cuenta.</p>
      {error && <Aviso tipo="error">{error}</Aviso>}
    </section>
  );
}
