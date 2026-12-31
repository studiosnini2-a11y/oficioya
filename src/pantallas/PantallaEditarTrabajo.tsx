import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { carpetaTrabajo } from '../fotos/rutas.ts';
import { esEditable } from '../publicaciones/estados.ts';
import { esquemaTrabajo, MAXIMO_FOTOS } from '../publicaciones/esquemas.ts';
import { paraCampoFecha } from '../publicaciones/formato.ts';
import { FormularioPublicacion } from '../publicaciones/FormularioPublicacion.tsx';
import { NOTA_REVISION } from '../publicaciones/textos.ts';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

const LISTADO = '/contratar/trabajos';

/** Publica un trabajo nuevo o edita uno existente, según la dirección. */
export function PantallaEditarTrabajo() {
  const { id } = useParams();
  const { publicaciones } = useServicios();
  const { estado: sesion } = useSesion();
  const navegar = useNavigate();
  const [idFinal] = useState(() => id ?? publicaciones.nuevoId());
  const lectura = usePublicacion(id, publicaciones.leerTrabajo);
  if (sesion.tipo !== 'activa') return null;

  const { uid } = sesion.usuario;
  const trabajo = lectura.tipo === 'lista' ? lectura.valor : null;
  const sePuedeEditar = !id || (trabajo?.clientId === uid && esEditable(trabajo.status));

  return (
    <PaginaSimple volverA={LISTADO} etiquetaVolver="Mis trabajos">
      <h1 className="text-xl font-bold">{id ? 'Editar trabajo' : 'Publicar trabajo'}</h1>
      {lectura.tipo === 'cargando' && <p className="mt-4 text-suave">Cargando…</p>}
      {lectura.tipo === 'error' && (
        <div className="mt-4">
          <Aviso tipo="error">{lectura.mensaje}</Aviso>
        </div>
      )}
      {lectura.tipo === 'lista' && !sePuedeEditar && (
        <div className="mt-4">
          <Aviso tipo="error">Este trabajo no existe o ya no se puede editar.</Aviso>
        </div>
      )}
      {lectura.tipo === 'lista' && sePuedeEditar && (
        <FormularioPublicacion
          esquema={esquemaTrabajo}
          inicial={trabajo}
          comunaSugerida={sesion.perfil.comuna}
          nota={id ? NOTA_REVISION.edicion : NOTA_REVISION.nueva}
          textos={{
            ejemploTitulo: 'Por ejemplo: Reparar enchufe de la cocina.',
            ayudaDescripcion: 'No escribas tu dirección ni tu teléfono: esto lo ve cualquiera.',
            monto: 'Presupuesto en pesos',
            ayudaMonto: 'Lo que pagarías por todo el trabajo. Mínimo $5.000.',
            fotos: 'Fotos (opcional)',
          }}
          fotos={{
            maximo: MAXIMO_FOTOS.trabajo,
            carpeta: carpetaTrabajo({ clientId: uid, id: idFinal }),
          }}
          extra={(errores) => (
            <Campo
              nombre="fecha"
              etiqueta="Fecha y hora (opcional)"
              ayuda="Déjala vacía si prefieres convenirla."
              error={errores.fecha}
              type="datetime-local"
              defaultValue={trabajo?.fecha ? paraCampoFecha(trabajo.fecha) : ''}
            />
          )}
          guardar={(datos, fotos) => publicaciones.guardarTrabajo(uid, idFinal, datos, fotos)}
          alGuardar={() =>
            navegar(LISTADO, {
              replace: true,
              state: { aviso: id ? 'Cambios enviados a revisión.' : 'Trabajo enviado a revisión.' },
            })
          }
        />
      )}
    </PaginaSimple>
  );
}
