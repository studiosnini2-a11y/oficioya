import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Confirmacion } from '../componentes/Confirmacion.tsx';
import { EnlaceBoton } from '../componentes/EnlaceBoton.tsx';
import { PideCuenta } from '../componentes/PideCuenta.tsx';
import { useAvisoDeNavegacion } from '../componentes/useAvisoDeNavegacion.ts';
import { useSesion } from '../cuentas/contexto.ts';
import { useServicios } from '../servicios/contexto.ts';
import { esEditable, NOMBRE_ESTADO } from './estados.ts';
import { ListaPublicaciones } from './ListaPublicaciones.tsx';
import { TarjetaOficio } from './TarjetaOficio.tsx';
import type { Oficio } from './tipos.ts';
import { usePaginas } from './usePaginas.ts';

/** Se usa en "Modo trabajar" y en "Mi cuenta". */
export function MisOficios({ titulo }: { titulo: string }) {
  const { estado } = useSesion();
  return (
    <>
      <h1 className="text-xl font-bold">{titulo}</h1>
      {estado.tipo === 'activa' ? (
        <Lista key={estado.usuario.uid} uid={estado.usuario.uid} />
      ) : (
        <PideCuenta para="publicar tu oficio" />
      )}
    </>
  );
}

function Lista({ uid }: { uid: string }) {
  const { publicaciones } = useServicios();
  const paginas = usePaginas(uid, () => publicaciones.misOficios(uid));
  const [porBorrar, setPorBorrar] = useState<Oficio | null>(null);
  const [borrado, setBorrado] = useState(false);
  const avisoAnterior = useAvisoDeNavegacion();
  const aviso = borrado ? 'Oficio borrado.' : avisoAnterior;

  return (
    <>
      <div className="mt-3 flex flex-col gap-3">
        <EnlaceBoton to="/trabajar/oficio/nuevo">
          <Plus aria-hidden className="size-5" />
          Publicar oficio
        </EnlaceBoton>
        {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
      </div>
      <ListaPublicaciones
        paginas={paginas}
        vacio={{
          titulo: 'Aún no publicas oficios',
          detalle: 'Cuenta qué sabes hacer y muestra fotos de tus trabajos.',
        }}
      >
        {(oficio) => (
          <TarjetaOficio
            oficio={oficio}
            etiquetas={[NOMBRE_ESTADO[oficio.status]]}
            acciones={
              <>
                {esEditable(oficio.status) && (
                  <EnlaceBoton
                    variante="secundario"
                    to={`/trabajar/oficio/${oficio.id}/editar`}
                    aria-label={`Editar ${oficio.titulo}`}
                  >
                    Editar
                  </EnlaceBoton>
                )}
                <Boton
                  variante="secundario"
                  aria-label={`Borrar ${oficio.titulo}`}
                  onClick={() => setPorBorrar(oficio)}
                >
                  Borrar
                </Boton>
              </>
            }
          />
        )}
      </ListaPublicaciones>
      {porBorrar && (
        <Confirmacion
          titulo="¿Borrar este oficio?"
          detalle={`"${porBorrar.titulo}" y sus fotos se borrarán. No se puede deshacer.`}
          textoConfirmar="Sí, borrar oficio"
          accion={() => publicaciones.borrarOficio(porBorrar.id)}
          alTerminar={() => {
            setPorBorrar(null);
            setBorrado(true);
            paginas.recargar();
          }}
          alCerrar={() => setPorBorrar(null)}
        />
      )}
    </>
  );
}
