import { useState } from 'react';
import { otraPersona } from '../chats/partes.ts';
import type { Chat } from '../chats/tipos.ts';
import { Boton } from '../componentes/Boton.tsx';
import { CampoLista, CampoTexto } from '../componentes/Campo.tsx';
import { Dialogo } from '../componentes/Dialogo.tsx';
import { useServicios } from '../servicios/contexto.ts';
import { esquemaCancelacion, esquemaReclamo, MOTIVOS } from './esquemas.ts';
import { FormularioProblema } from './FormularioProblema.tsx';

type Paso = 'elegir' | 'cancelar' | 'reclamar';

interface Props {
  chat: Chat;
  uid: string;
  texto: string;
  /** Solo mientras nadie lo ha marcado como realizado. */
  puedeCancelar: boolean;
}

/** Cancelar un trabajo ya aceptado o abrir un reclamo. */
export function BotonProblema({ chat, uid, texto, puedeCancelar }: Props) {
  const { reclamos } = useServicios();
  const inicio: Paso = puedeCancelar ? 'elegir' : 'reclamar';
  const [paso, setPaso] = useState<Paso | null>(null);
  const cerrar = () => setPaso(null);
  const volver = () => setPaso(puedeCancelar ? 'elegir' : null);
  const { nombre } = otraPersona(chat, uid);

  return (
    <>
      <Boton variante="secundario" onClick={() => setPaso(inicio)}>
        {texto}
      </Boton>
      {paso === 'elegir' && (
        <Dialogo titulo="¿Qué necesitas hacer?" alCerrar={cerrar}>
          <h2 className="text-lg font-bold">¿Qué necesitas hacer?</h2>
          <p className="text-suave">
            Cancela si el trabajo no se hará. Abre un reclamo si no logran ponerse de acuerdo.
          </p>
          <div className="flex flex-col gap-2">
            <Boton variante="secundario" onClick={() => setPaso('cancelar')}>
              Cancelar el trabajo
            </Boton>
            <Boton variante="secundario" onClick={() => setPaso('reclamar')}>
              Abrir un reclamo
            </Boton>
            <Boton variante="secundario" onClick={cerrar}>
              Volver
            </Boton>
          </div>
        </Dialogo>
      )}
      {paso === 'cancelar' && (
        <Dialogo titulo="Cancelar el trabajo" alCerrar={cerrar}>
          <h2 className="text-lg font-bold">Cancelar el trabajo</h2>
          <p className="text-suave wrap-anywhere">
            Avisaremos a {nombre}, el chat se cerrará y no podrán calificarse. No se puede deshacer.
          </p>
          <FormularioProblema
            esquema={esquemaCancelacion}
            textoEnviar="Sí, cancelar trabajo"
            enviar={({ motivo }) => reclamos.cancelarEnCurso(chat.jobId, motivo)}
            alTerminar={cerrar}
            alVolver={volver}
          >
            {(errores) => (
              <CampoTexto
                nombre="motivo"
                etiqueta="¿Por qué lo cancelas?"
                ayuda={`Lo leerá ${nombre}. Por ejemplo: no llegó a la hora acordada.`}
                error={errores.motivo}
                rows={3}
              />
            )}
          </FormularioProblema>
        </Dialogo>
      )}
      {paso === 'reclamar' && (
        <Dialogo titulo="Abrir un reclamo" alCerrar={cerrar}>
          <h2 className="text-lg font-bold">Abrir un reclamo</h2>
          <p className="text-suave wrap-anywhere">
            La administración de OficioYa leerá este chat, con sus fotos, y decidirá si el trabajo
            queda realizado o cancelado. OficioYa no maneja el pago, así que no puede devolver
            dinero.
          </p>
          <FormularioProblema
            esquema={esquemaReclamo}
            textoEnviar="Abrir reclamo"
            enviar={(datos) => reclamos.abrir(chat.jobId, datos)}
            alTerminar={cerrar}
            alVolver={volver}
          >
            {(errores) => (
              <>
                <CampoLista
                  nombre="motivo"
                  etiqueta="Motivo"
                  opciones={MOTIVOS}
                  defaultValue=""
                  error={errores.motivo}
                />
                <CampoTexto
                  nombre="detalle"
                  etiqueta="¿Qué pasó?"
                  ayuda={`También lo leerá ${nombre}. Hay un solo reclamo por trabajo.`}
                  error={errores.detalle}
                />
              </>
            )}
          </FormularioProblema>
        </Dialogo>
      )}
    </>
  );
}
