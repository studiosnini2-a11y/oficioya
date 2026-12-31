import { Aviso } from '../componentes/Aviso.tsx';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { achicarFoto } from '../fotos/achicar.ts';
import { BotonElegirFotos } from '../fotos/BotonElegirFotos.tsx';
import { NOMBRE_DOCUMENTO, type Documento } from './tipos.ts';

export interface FotoDocumento {
  foto: Blob;
  /** Dirección local, solo para mostrarla antes de enviarla. */
  vista: string;
}

interface Props {
  documento: Documento;
  ayuda: string;
  elegida: FotoDocumento | undefined;
  error: string | undefined;
  desactivado: boolean;
  alElegir: (foto: FotoDocumento) => void;
}

/** Una de las tres fotos. Elegir otra reemplaza la anterior. */
export function CampoDocumento(props: Props) {
  const { documento, ayuda, elegida, error, desactivado, alElegir } = props;
  const { enviando: preparando, error: falla, enviar } = useEnvio();
  const nombre = NOMBRE_DOCUMENTO[documento];
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-medium">{nombre}</legend>
      {elegida && (
        <img
          src={elegida.vista}
          alt={nombre}
          className="max-h-60 w-full rounded-lg bg-panel object-contain"
        />
      )}
      <BotonElegirFotos
        etiqueta={
          preparando ? 'Preparando foto…' : `${elegida ? 'Cambiar' : 'Agregar'}: ${nombre.toLowerCase()}`
        }
        desactivado={desactivado || preparando}
        alElegir={([archivo]) => {
          if (!archivo) return;
          void enviar(async () => {
            const foto = await achicarFoto(archivo);
            alElegir({ foto, vista: URL.createObjectURL(foto) });
          });
        }}
      />
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : (
        <p className="text-sm text-suave">{ayuda}</p>
      )}
      {falla && <Aviso tipo="error">{falla}</Aviso>}
    </fieldset>
  );
}
