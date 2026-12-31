import { useLocation, useParams } from 'react-router';
import { Estrellas } from '../calificaciones/Estrellas.tsx';
import { ResumenCalificaciones } from '../calificaciones/ResumenCalificaciones.tsx';
import type { Calificacion } from '../calificaciones/tipos.ts';
import { NOMBRE_ROL } from '../chats/partes.ts';
import { Aviso } from '../componentes/Aviso.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { Avatar } from '../fotos/Avatar.tsx';
import { InsigniaVerificada } from '../identidad/InsigniaVerificada.tsx';
import { formatoDia } from '../publicaciones/formato.ts';
import { ListaPublicaciones } from '../publicaciones/ListaPublicaciones.tsx';
import { usePaginas } from '../publicaciones/usePaginas.ts';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

/** Perfil que ven las demás personas: promedio y comentarios recibidos. */
export function PantallaPersona() {
  const { uid = '' } = useParams();
  const { state } = useLocation();
  const desde: unknown = state?.desde;
  return (
    <PaginaSimple volverA={typeof desde === 'string' ? desde : '/'} etiquetaVolver="Volver">
      <Persona key={uid} uid={uid} />
    </PaginaSimple>
  );
}

function Persona({ uid }: { uid: string }) {
  const { calificaciones } = useServicios();
  const lectura = usePublicacion(uid, calificaciones.leerPersona);
  const recibidas = usePaginas(uid, () => calificaciones.recibidas(uid));
  const persona = lectura.tipo === 'lista' ? lectura.valor : null;
  if (!persona) {
    return (
      <>
        <h1 className="text-xl font-bold">Perfil</h1>
        <div className="mt-4">
          {lectura.tipo === 'cargando' ? (
            <p className="text-suave">Cargando…</p>
          ) : (
            <Aviso tipo="error">
              {lectura.tipo === 'error' ? lectura.mensaje : 'No encontramos a esta persona.'}
            </Aviso>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <Avatar
          uid={uid}
          nombre={persona.nombre}
          foto={persona.foto}
          className="size-14 bg-marca text-xl text-white"
        />
        <div className="min-w-0">
          <h1 className="text-xl font-bold wrap-anywhere">{persona.nombre}</h1>
          <p className="text-suave">{persona.comuna}</p>
          {persona.verificada && <InsigniaVerificada />}
        </div>
      </div>
      <div className="mt-4">
        <ResumenCalificaciones resumenes={persona.calificaciones} />
      </div>
      <h2 className="mt-6 text-lg font-bold">Comentarios</h2>
      <ListaPublicaciones
        paginas={recibidas}
        vacio={{
          titulo: 'Aún no tiene calificaciones',
          detalle: 'Aparecen cuando termina un trabajo y la otra persona le pone nota.',
        }}
      >
        {(calificacion) => <Comentario calificacion={calificacion} />}
      </ListaPublicaciones>
    </>
  );
}

function Comentario({ calificacion }: { calificacion: Calificacion }) {
  const { autorNombre, paraRol, categoria, nota, comentario, creadoEn } = calificacion;
  return (
    <article
      aria-label={`Calificación de ${autorNombre}`}
      className="flex flex-col gap-1 rounded-xl border border-borde bg-white p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <Estrellas nota={nota} />
        <time dateTime={creadoEn.toISOString()} className="text-sm text-suave">
          {formatoDia(creadoEn)}
        </time>
      </div>
      {comentario && <p className="whitespace-pre-line wrap-anywhere">{comentario}</p>}
      <p className="text-sm text-suave wrap-anywhere">
        {autorNombre} · {categoria} · Como {NOMBRE_ROL[paraRol].toLowerCase()}
      </p>
    </article>
  );
}
