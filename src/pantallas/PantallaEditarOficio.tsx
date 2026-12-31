import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { carpetaOficio } from '../fotos/rutas.ts';
import { esEditable } from '../publicaciones/estados.ts';
import { esquemaOficio, MAXIMO_FOTOS } from '../publicaciones/esquemas.ts';
import { FormularioPublicacion } from '../publicaciones/FormularioPublicacion.tsx';
import { NOTA_REVISION } from '../publicaciones/textos.ts';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

const LISTADO = '/trabajar/oficio';

/** Publica un oficio nuevo o edita uno existente, según la dirección. */
export function PantallaEditarOficio() {
  const { id } = useParams();
  const { publicaciones } = useServicios();
  const { estado: sesion } = useSesion();
  const navegar = useNavigate();
  const [idFinal] = useState(() => id ?? publicaciones.nuevoId());
  const lectura = usePublicacion(id, publicaciones.leerOficio);
  if (sesion.tipo !== 'activa') return null;

  const { uid } = sesion.usuario;
  const oficio = lectura.tipo === 'lista' ? lectura.valor : null;
  const sePuedeEditar = !id || (oficio?.workerId === uid && esEditable(oficio.status));

  return (
    <PaginaSimple volverA={LISTADO} etiquetaVolver="Mi oficio">
      <h1 className="text-xl font-bold">{id ? 'Editar oficio' : 'Publicar oficio'}</h1>
      {lectura.tipo === 'cargando' && <p className="mt-4 text-suave">Cargando…</p>}
      {lectura.tipo === 'error' && (
        <div className="mt-4">
          <Aviso tipo="error">{lectura.mensaje}</Aviso>
        </div>
      )}
      {lectura.tipo === 'lista' && !sePuedeEditar && (
        <div className="mt-4">
          <Aviso tipo="error">Este oficio no existe o ya no se puede editar.</Aviso>
        </div>
      )}
      {lectura.tipo === 'lista' && sePuedeEditar && (
        <FormularioPublicacion
          esquema={esquemaOficio}
          inicial={oficio}
          comunaSugerida={sesion.perfil.comuna}
          nota={id ? NOTA_REVISION.edicion : NOTA_REVISION.nueva}
          textos={{
            ejemploTitulo: 'Por ejemplo: Gasfitería a domicilio.',
            ayudaDescripcion:
              'Tu experiencia y disponibilidad. No escribas tu teléfono: esto lo ve cualquiera.',
            monto: 'Tarifa base en pesos',
            ayudaMonto: 'Se mostrará como "Desde". Mínimo $5.000.',
            fotos: 'Fotos de tus trabajos (opcional)',
          }}
          fotos={{
            maximo: MAXIMO_FOTOS.oficio,
            carpeta: carpetaOficio({ workerId: uid, id: idFinal }),
          }}
          guardar={(datos, fotos) => publicaciones.guardarOficio(uid, idFinal, datos, fotos)}
          alGuardar={() =>
            navegar(LISTADO, {
              replace: true,
              state: { aviso: id ? 'Cambios enviados a revisión.' : 'Oficio enviado a revisión.' },
            })
          }
        />
      )}
    </PaginaSimple>
  );
}
