import { httpsCallable } from 'firebase/functions';
import type { ServiciosFirebase } from '../firebase/cliente.ts';
import type { ServicioOfertas } from './tipos.ts';

export function crearServicioOfertas({
  functions,
}: Pick<ServiciosFirebase, 'functions'>): ServicioOfertas {
  const funcion = (nombre: string) => {
    const llamar = httpsCallable(functions, nombre, { timeout: 20_000 });
    return async (datos: object) => {
      await llamar(datos);
    };
  };
  const enviar = funcion('enviarOferta');
  const responder = funcion('responderOferta');
  const marcarRealizado = funcion('marcarRealizado');

  return {
    enviar: (trabajoId, workerId, { monto, fecha }) =>
      enviar({ trabajoId, workerId, monto, fecha: fecha.getTime() }),
    responder: (trabajoId, ofertaId, acepta) => responder({ trabajoId, ofertaId, acepta }),
    marcarRealizado: (trabajoId) => marcarRealizado({ trabajoId }),
  };
}
