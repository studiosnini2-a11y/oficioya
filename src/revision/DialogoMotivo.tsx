import { CampoTexto } from '../componentes/Campo.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { esquemaRevision } from '../reclamos/esquemas.ts';
import { FormularioProblema } from '../reclamos/FormularioProblema.tsx';

const TEXTOS = {
  rechazar: {
    pregunta: '¿Rechazar esta publicación?',
    detalle: 'No se mostrará. Quien la publicó podrá corregirla y enviarla de nuevo.',
    confirmar: 'Sí, rechazar',
  },
  darDeBaja: {
    pregunta: '¿Dar de baja esta publicación?',
    detalle:
      'Dejará de mostrarse y quien la publicó no podrá editarla. Si es un trabajo con postulantes, sus chats se cerrarán. No se puede deshacer.',
    confirmar: 'Sí, dar de baja',
  },
};

interface Props {
  decision: keyof typeof TEXTOS;
  /** De la publicación. */
  titulo: string;
  enviar: (motivo: string) => Promise<void>;
  alTerminar: () => void;
  alCerrar: () => void;
}

/** Pide el motivo, que siempre lee quien publicó. */
export function DialogoMotivo({ decision, titulo, enviar, alTerminar, alCerrar }: Props) {
  const { pregunta, detalle, confirmar } = TEXTOS[decision];
  return (
    <Dialogo titulo={pregunta} alCerrar={alCerrar}>
      <h2 className="text-lg font-bold">{pregunta}</h2>
      <p className="font-medium wrap-anywhere">{titulo}</p>
      <p className="text-suave">{detalle}</p>
      <FormularioProblema
        esquema={esquemaRevision}
        textoEnviar={confirmar}
        enviar={({ motivo }) => enviar(motivo)}
        alTerminar={alTerminar}
        alVolver={alCerrar}
      >
        {(errores) => (
          <CampoTexto
            nombre="motivo"
            etiqueta="Motivo"
            ayuda="Lo leerá quien la publicó. Por ejemplo: incluye un teléfono en la descripción."
            error={errores.motivo}
            rows={3}
          />
        )}
      </FormularioProblema>
    </Dialogo>
  );
}
