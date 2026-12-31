import { useEnvio } from '../cuentas/useEnvio.ts';
import { Aviso } from './Aviso.tsx';
import { Boton } from './Boton.tsx';
import { Dialogo } from './Dialogo.tsx';

interface Props {
  titulo: string;
  detalle: string;
  textoConfirmar: string;
  variante?: 'principal' | 'peligro';
  /** Se cierra sola si termina bien; si falla, muestra el error. */
  accion: () => Promise<void>;
  alTerminar: () => void;
  alCerrar: () => void;
}

export function Confirmacion(props: Props) {
  const { titulo, detalle, textoConfirmar, variante = 'peligro' } = props;
  const { accion, alTerminar, alCerrar } = props;
  const { enviando, error, enviar } = useEnvio();
  return (
    <Dialogo titulo={titulo} alCerrar={() => !enviando && alCerrar()}>
      <h2 className="text-lg font-bold">{titulo}</h2>
      <p className="text-suave">{detalle}</p>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="flex flex-col gap-2">
        <Boton
          variante={variante}
          disabled={enviando}
          onClick={async () => {
            if (await enviar(accion)) alTerminar();
          }}
        >
          {enviando ? 'Un momento…' : textoConfirmar}
        </Boton>
        <Boton variante="secundario" disabled={enviando} onClick={alCerrar}>
          Volver
        </Boton>
      </div>
    </Dialogo>
  );
}
