import { useEffect, useState, type ReactNode } from 'react';
import { ContextoSesion, type Sesion } from './contexto.ts';
import type { EstadoSesion, ServicioCuentas } from './tipos.ts';

const CLAVE_INVITADO = 'oficioya.invitado';

interface Props {
  servicio: ServicioCuentas;
  children: ReactNode;
}

export function ProveedorSesion({ servicio, children }: Props) {
  const [estado, setEstado] = useState<EstadoSesion>({ tipo: 'cargando' });
  const [intento, setIntento] = useState(0);
  const [eligioMirar, setEligioMirar] = useState(
    () => sessionStorage.getItem(CLAVE_INVITADO) === 'si',
  );

  useEffect(() => {
    // Si la sesión cambia mientras se lee un perfil, esa respuesta se descarta.
    let turno = 0;
    const dejarDeObservar = servicio.observarUsuario(async (usuario) => {
      const miTurno = ++turno;
      if (!usuario) {
        setEstado({ tipo: 'invitado' });
        return;
      }
      setEstado({ tipo: 'cargando' });
      try {
        const perfil = await servicio.leerPerfil(usuario.uid);
        if (miTurno !== turno) return;
        setEstado(perfil ? { tipo: 'activa', usuario, perfil } : { tipo: 'sinPerfil', usuario });
      } catch (error) {
        if (miTurno !== turno) return;
        console.error(error);
        setEstado({ tipo: 'error' });
      }
    });
    return () => {
      turno++;
      dejarDeObservar();
    };
  }, [servicio, intento]);

  const uidActivo = estado.tipo === 'activa' ? estado.usuario.uid : null;
  useEffect(() => {
    if (!uidActivo) return;
    return servicio.observarVerificacion(uidActivo, (verificada) =>
      setEstado((actual) =>
        actual.tipo === 'activa' &&
        actual.usuario.uid === uidActivo &&
        actual.perfil.verificada !== verificada
          ? { ...actual, perfil: { ...actual.perfil, verificada } }
          : actual,
      ),
    );
  }, [servicio, uidActivo]);

  const sesion: Sesion = {
    estado,
    eligioMirar,
    acceso: servicio,
    mirarComoInvitado() {
      sessionStorage.setItem(CLAVE_INVITADO, 'si');
      setEligioMirar(true);
    },
    reintentar() {
      setEstado({ tipo: 'cargando' });
      setIntento((n) => n + 1);
    },
    async guardarPerfil(datos) {
      if (estado.tipo !== 'sinPerfil' && estado.tipo !== 'activa') {
        throw new Error('No hay una sesión iniciada');
      }
      const { usuario } = estado;
      await servicio.guardarPerfil(usuario.uid, datos);
      setEstado((actual) =>
        'usuario' in actual && actual.usuario.uid === usuario.uid
          ? {
              tipo: 'activa',
              usuario,
              perfil: {
                foto: null,
                verificada: false,
                ...(actual.tipo === 'activa' && actual.perfil),
                ...datos,
              },
            }
          : actual,
      );
    },
    async cambiarFoto(nueva) {
      if (estado.tipo !== 'activa') throw new Error('No hay una sesión iniciada');
      const { uid } = estado.usuario;
      const foto = await servicio.guardarFoto(uid, nueva);
      setEstado((actual) =>
        actual.tipo === 'activa' && actual.usuario.uid === uid
          ? { ...actual, perfil: { ...actual.perfil, foto } }
          : actual,
      );
    },
    async cerrarSesion() {
      await servicio.cerrarSesion();
      sessionStorage.removeItem(CLAVE_INVITADO);
      setEligioMirar(false);
    },
  };

  return <ContextoSesion value={sesion}>{children}</ContextoSesion>;
}
