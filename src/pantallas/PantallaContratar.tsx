import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { PaginaSimple } from '../componentes/PaginaSimple.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import { carpetaTrabajo } from '../fotos/rutas.ts';
import { PAGO_POR_FUERA } from '../ofertas/textos.ts';
import { esquemaContratacion, MAXIMO_FOTOS } from '../publicaciones/esquemas.ts';
import { FormularioPublicacion } from '../publicaciones/FormularioPublicacion.tsx';
import { usePublicacion } from '../publicaciones/usePublicacion.ts';
import { useServicios } from '../servicios/contexto.ts';

/** Contrata directo a quien publicó un oficio: solo lo ven las dos partes. */
export function PantallaContratar() {
  const { oficioId = '' } = useParams();
  const { publicaciones } = useServicios();
  const { estado: sesion } = useSesion();
  const navegar = useNavigate();
  const [trabajoId] = useState(() => publicaciones.nuevoId());
  const lectura = usePublicacion(oficioId, publicaciones.leerOficio);
  if (sesion.tipo !== 'activa') return null;

  const { uid } = sesion.usuario;
  const leido = lectura.tipo === 'lista' ? lectura.valor : null;
  // Quien administra puede leer también los que no están aprobados.
  const oficio = leido?.status === 'OPEN' ? leido : null;
  return (
    <PaginaSimple volverA="/contratar/buscar" etiquetaVolver="Buscar">
      <h1 className="text-xl font-bold">
        {oficio ? `Contratar a ${oficio.nombre}` : 'Contratar directo'}
      </h1>
      {lectura.tipo === 'cargando' && <p className="mt-4 text-suave">Cargando…</p>}
      {lectura.tipo === 'error' && (
        <div className="mt-4">
          <Aviso tipo="error">{lectura.mensaje}</Aviso>
        </div>
      )}
      {lectura.tipo === 'lista' && (!oficio || oficio.workerId === uid) && (
        <div className="mt-4">
          <Aviso tipo="error">
            {oficio ? 'Este oficio es tuyo.' : 'Este oficio ya no está publicado.'}
          </Aviso>
        </div>
      )}
      {oficio && oficio.workerId !== uid && (
        <>
          <p className="mt-1 text-suave">
            Solo {oficio.nombre} verá esta oferta, y podrá aceptarla o rechazarla. {PAGO_POR_FUERA}
          </p>
          <FormularioPublicacion
            esquema={esquemaContratacion}
            inicial={null}
            comunaSugerida={sesion.perfil.comuna}
            categoriaFija={oficio.categoria}
            textoEnviar="Enviar oferta"
            textos={{
              ejemploTitulo: 'Por ejemplo: Reparar enchufe de la cocina.',
              ayudaDescripcion: 'Cuenta qué necesitas. La dirección pueden acordarla en el chat.',
              monto: 'Monto en pesos',
              ayudaMonto: 'Lo que ofreces por todo el trabajo. Mínimo $5.000.',
              fotos: 'Fotos (opcional)',
            }}
            fotos={{
              maximo: MAXIMO_FOTOS.trabajo,
              carpeta: carpetaTrabajo({ clientId: uid, id: trabajoId }),
            }}
            extra={(errores) => (
              <Campo
                nombre="fecha"
                etiqueta="Fecha y hora acordada"
                ayuda={`Cuándo irá ${oficio.nombre}. Si no puede, te lo dirá en el chat.`}
                error={errores.fecha}
                type="datetime-local"
              />
            )}
            guardar={async (datos, fotos) => {
              const chatId = await publicaciones.contratarDirecto(
                uid,
                trabajoId,
                oficio.id,
                datos,
                fotos,
              );
              await navegar(`/chats/${chatId}`, { replace: true });
            }}
          />
        </>
      )}
    </PaginaSimple>
  );
}
