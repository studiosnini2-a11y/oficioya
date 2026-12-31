import type { Oficio, Pagina, ServicioPublicaciones, Trabajo } from '../publicaciones/tipos.ts';

const comunes = {
  descripcion: 'Descripción ficticia para probar.',
  comuna: 'Macul',
  monto: 30000,
  fotos: [],
  motivoRevision: null,
  actualizadoEn: new Date('2026-12-30T15:00:00Z'),
};

export const TRABAJO: Trabajo = {
  ...comunes,
  id: 'trabajo-de-ana',
  clientId: 'ana',
  nombre: 'Ana Ficticia',
  titulo: 'Reparar enchufe',
  categoria: 'Electricidad',
  fecha: null,
  status: 'OPEN',
  workerId: null,
  acuerdo: null,
};

export const OFICIO: Oficio = {
  ...comunes,
  id: 'oficio-de-ana',
  workerId: 'ana',
  nombre: 'Ana Ficticia',
  foto: null,
  titulo: 'Gasfitería a domicilio',
  categoria: 'Gasfitería',
  status: 'OPEN',
};

export const pagina = <T>(...items: T[]): Pagina<T> => ({ items, siguiente: null });

/** Publicaciones en memoria para probar pantallas sin Firebase. */
export function crearPublicacionesFicticias(
  cambios: Partial<ServicioPublicaciones> = {},
): ServicioPublicaciones {
  return {
    nuevoId: () => 'id-nuevo',
    buscarTrabajos: async () => pagina(),
    misTrabajos: async () => pagina(),
    leerTrabajo: async () => null,
    guardarTrabajo: async () => {},
    cancelarTrabajo: async () => {},
    contratarDirecto: async () => 'chat-nuevo',
    buscarOficios: async () => pagina(),
    misOficios: async () => pagina(),
    leerOficio: async () => null,
    guardarOficio: async () => {},
    borrarOficio: async () => {},
    trabajosPorEstado: async () => pagina(),
    oficiosPorEstado: async () => pagina(),
    revisar: async () => {},
    ...cambios,
  };
}
