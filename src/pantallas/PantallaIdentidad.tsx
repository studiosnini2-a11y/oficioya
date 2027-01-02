import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { esDemostracion } from '../config/demostracion.ts';
import { useSesion } from '../cuentas/contexto.ts';
import type { Perfil } from '../cuentas/tipos.ts';
import { FormularioIdentidad } from '../identidad/FormularioIdentidad.tsx';
import { InsigniaVerificada } from '../identidad/InsigniaVerificada.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

/** Verificación propia: enviar los documentos o ver en qué va la revisión. */
export function PantallaIdentidad() {
  const { estado } = useSesion();
  const { state } = useLocation();
  const [envios, setEnvios] = useState(0);
  if (estado.tipo !== 'activa') return null;
  const { usuario, perfil } = estado;
  const desde: unknown = state?.desde;
  return (
    <PaginaSimple
      volverA={typeof desde === 'string' ? desde : '/perfil'}
      etiquetaVolver={typeof desde === 'string' ? 'Volver' : 'Mi cuenta'}
    >
      <h1 className="text-xl font-bold">Verificación de identidad</h1>
      {perfil.verificada ? (
        <Cuadro>
          <InsigniaVerificada />
          <p>Ya puedes publicar, postular y contratar.</p>
        </Cuadro>
      ) : (
        <SinVerificar
          key={`${usuario.uid} ${envios}`}
          uid={usuario.uid}
          perfil={perfil}
          alEnviar={() => setEnvios((n) => n + 1)}
        />
      )}
    </PaginaSimple>
  );
}

function Cuadro({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 flex flex-col gap-2 rounded-xl border border-borde bg-white p-4">
      {children}
    </div>
  );
}

interface Props {
  uid: string;
  perfil: Perfil;
  alEnviar: () => void;
}

function SinVerificar({ uid, perfil, alEnviar }: Props) {
  const { identidad } = useServicios();
  const lectura = usePublicacion(uid, identidad.leer);
  if (lectura.tipo === 'cargando') return <p className="mt-4 text-suave">Cargando…</p>;
  if (lectura.tipo === 'error') {
    return (
      <div className="mt-4">
        <Aviso tipo="error">{lectura.mensaje}</Aviso>
      </div>
    );
  }
  const anterior = lectura.valor;
  if (anterior?.status === 'PENDING') {
    return (
      <Cuadro>
        <p className="font-semibold">Tus documentos están en revisión</p>
        <p className="text-suave">
          Vuelve aquí para ver el resultado. Mientras tanto puedes mirar trabajos y trabajadores.
        </p>
      </Cuadro>
    );
  }
  return (
    <>
      <p className="mt-1 text-suave">
        La pedimos una vez, antes de publicar, postular o contratar, para evitar estafas.
      </p>
      {!esDemostracion() && (
        <p className="mt-4 rounded-lg border border-estrella bg-white px-3 py-2">
          <strong>Versión de prueba:</strong> no envíes documentos reales. Usa un RUT inventado y
          fotos de cualquier otra cosa.
        </p>
      )}
      {anterior?.motivoRevision && (
        <div className="mt-4">
          <Aviso tipo="error">
            No quedó verificada. Motivo: {anterior.motivoRevision} Puedes enviar todo de nuevo.
          </Aviso>
        </div>
      )}
      <Cuadro>
        <p>
          Tu nombre en la app es <strong className="wrap-anywhere">{perfil.nombre}</strong>. Debe ser
          el de tu carnet: después de verificarte no podrás cambiarlo.
        </p>
        <Link
          to="/perfil/datos"
          className="flex min-h-11 items-center font-semibold text-marca underline"
        >
          Cambiar mi nombre
        </Link>
      </Cuadro>
      <FormularioIdentidad alEnviar={alEnviar} />
    </>
  );
}
