import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { esDemostracion } from '../config/demostracion.ts';
import { validarFormulario, type ErroresCampos } from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';
import { useServicios } from '../servicios/contexto.ts';
import { CampoDocumento, type FotoDocumento } from './CampoDocumento.tsx';
import { CONSENTIMIENTO } from './consentimiento.ts';
import { DocumentosDeMuestra } from './DocumentosDeMuestra.tsx';
import { esquemaIdentidad } from './esquema.ts';
import { descargarMuestras } from './muestra.ts';
import { inventarRut, mostrarRut } from './rut.ts';
import { DOCUMENTOS, type Documento } from './tipos.ts';

const AYUDA: Record<Documento, string> = {
  frente: 'Que se lean todos los datos, sin reflejos.',
  reverso: 'Que se vea completo, sin reflejos.',
  selfie: 'Tu cara de frente y con buena luz. No será tu foto de perfil.',
};

/** Envía el RUT y las fotos. alEnviar se llama solo si se guardaron. */
export function FormularioIdentidad({ alEnviar }: { alEnviar: () => void }) {
  const { identidad } = useServicios();
  const { enviando, error, enviar } = useEnvio();
  const [envioId] = useState(() => identidad.nuevoId());
  const [errores, setErrores] = useState<ErroresCampos>({});
  const [fotos, setFotos] = useState<Partial<Record<Documento, FotoDocumento>>>({});
  const [rutInventado] = useState(() => (esDemostracion() ? mostrarRut(inventarRut()) : undefined));
  const vistas = useRef(new Set<string>());

  // Al salir, el navegador olvida las fotos elegidas.
  useEffect(() => {
    const abiertas = vistas.current;
    return () => abiertas.forEach((vista) => URL.revokeObjectURL(vista));
  }, []);

  async function alConfirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarFormulario(esquemaIdentidad, new FormData(evento.currentTarget));
    const { frente, reverso, selfie } = fotos;
    const faltan = rutInventado ? [] : DOCUMENTOS.filter((documento) => !fotos[documento]);
    setErrores({
      ...(validacion.ok ? {} : validacion.errores),
      ...Object.fromEntries(faltan.map((documento) => [documento, 'Falta esta foto.'])),
    });
    if (!validacion.ok) return;
    const { rut } = validacion.datos;
    let reunirFotos = descargarMuestras;
    if (!rutInventado) {
      if (!frente || !reverso || !selfie) return;
      const elegidas = { frente: frente.foto, reverso: reverso.foto, selfie: selfie.foto };
      reunirFotos = async () => elegidas;
    }
    if (await enviar(async () => identidad.enviar(envioId, { rut, fotos: await reunirFotos() }))) {
      alEnviar();
    }
  }

  return (
    <form
      noValidate
      onSubmit={alConfirmar}
      className="mt-4 flex flex-col gap-5 rounded-xl border border-borde bg-white p-4"
    >
      <Campo
        nombre="rut"
        etiqueta="RUT"
        ayuda={rutInventado ? 'Lo inventamos para esta demostración.' : 'Por ejemplo: 45.000.001-9.'}
        defaultValue={rutInventado}
        readOnly={Boolean(rutInventado)}
        error={errores.rut}
        autoComplete="off"
        maxLength={14}
      />
      {rutInventado ? (
        <DocumentosDeMuestra />
      ) : (
        DOCUMENTOS.map((documento) => (
          <CampoDocumento
            key={documento}
            documento={documento}
            ayuda={AYUDA[documento]}
            elegida={fotos[documento]}
            error={fotos[documento] ? undefined : errores[documento]}
            desactivado={enviando}
            alElegir={(foto) => {
              vistas.current.add(foto.vista);
              setFotos((actuales) => ({ ...actuales, [documento]: foto }));
            }}
          />
        ))
      )}
      <div>
        <label className="flex min-h-12 items-start gap-3 py-2">
          <input
            type="checkbox"
            name="autoriza"
            value="si"
            aria-invalid={errores.autoriza ? true : undefined}
            className="mt-0.5 size-6 shrink-0 accent-marca"
          />
          <span>{CONSENTIMIENTO.texto}</span>
        </label>
        {errores.autoriza && (
          <p role="alert" className="text-sm text-error">
            {errores.autoriza}
          </p>
        )}
      </div>
      <p className="text-sm text-suave">
        Los ve solo la administración. Las fotos se borran al terminar la revisión; guardamos tu RUT
        y el resultado.
      </p>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <Boton type="submit" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar a revisión'}
      </Boton>
    </form>
  );
}
