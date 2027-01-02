import type { Perfil, ServicioCuentas, Usuario } from '../cuentas/tipos.ts';

export const ANA: Usuario = {
  uid: 'ana',
  correo: 'ana@example.com',
  nombreSugerido: 'Ana Ficticia',
};

export const PERFIL_ANA: Perfil = {
  nombre: 'Ana Ficticia',
  comuna: 'Macul',
  telefono: '+56911111111',
  foto: null,
  verificada: true,
};

interface Opciones {
  usuario?: Usuario | null;
  perfil?: Perfil | null;
  /** Reemplaza funciones, por ejemplo para simular fallas. */
  cambios?: Partial<ServicioCuentas>;
}

/** Cuentas en memoria para probar pantallas sin Firebase. */
export function crearCuentasFicticias({
  usuario = null,
  perfil = null,
  cambios,
}: Opciones = {}): ServicioCuentas {
  let avisar: (usuario: Usuario | null) => void = () => {};
  const entrar = async () => avisar(ANA);
  return {
    observarUsuario(alCambiar) {
      avisar = alCambiar;
      alCambiar(usuario);
      return () => {};
    },
    registrar: entrar,
    ingresar: entrar,
    ingresarConGoogle: entrar,
    enviarRecuperacion: async () => {},
    cerrarSesion: async () => avisar(null),
    leerPerfil: async () => perfil,
    observarVerificacion: () => () => {},
    guardarPerfil: async () => {},
    guardarFoto: async (_uid, foto) => foto && 'fotoFicticia00000001',
    ...cambios,
  };
}
