import { CampoTexto } from '../componentes/Campo.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { esquemaRevision } from '../reclamos/esquemas.ts';
import { FormularioProblema } from '../reclamos/FormularioProblema.tsx';
import type { Identidad } from './tipos.ts';

interface Props {
  identidad: Identidad;
  enviar: (motivo: string) => Promise<void>;
  alTerminar: () => void;
  alCerrar: () => void;
}

/** Rechaza los documentos o, si ya estaban aprobados, quita la verificación. */
export function DialogoRechazo({ identidad, enviar, alTerminar, alCerrar }: Props) {
  const aprobada = identidad.status === 'APPROVED';
  const pregunta = aprobada ? '¿Quitar la verificación?' : '¿Rechazar estos documentos?';
  return (
    <Dialogo titulo={pregunta} alCerrar={alCerrar}>
      <h2 className="text-lg font-bold">{pregunta}</h2>
      <p className="font-medium wrap-anywhere">{identidad.nombre}</p>
      <p className="text-suave">
        {aprobada
          ? 'No podrá publicar, postular ni contratar hasta verificarse de nuevo. Lo que ya publicó se sigue viendo: dalo de baja en Publicaciones. Sus trabajos en curso y sus chats siguen.'
          : 'Las fotos se borrarán. La persona podrá corregir y enviar todo de nuevo.'}
      </p>
      <FormularioProblema
        esquema={esquemaRevision}
        textoEnviar={aprobada ? 'Sí, quitar' : 'Sí, rechazar'}
        enviar={({ motivo }) => enviar(motivo)}
        alTerminar={alTerminar}
        alVolver={alCerrar}
      >
        {(errores) => (
          <CampoTexto
            nombre="motivo"
            etiqueta="Motivo"
            ayuda="Lo leerá la persona. Por ejemplo: la foto del carnet está borrosa."
            error={errores.motivo}
            rows={3}
          />
        )}
      </FormularioProblema>
    </Dialogo>
  );
}
