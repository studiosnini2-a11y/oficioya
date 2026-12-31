const SIN_CONEXION = 'No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.';

const SIN_RESPUESTA = 'El servidor no respondió. Revisa tu internet e inténtalo de nuevo.';

const MENSAJES: Record<string, string> = {
  'auth/invalid-credential': 'El correo o la contraseña no coinciden.',
  'auth/wrong-password': 'El correo o la contraseña no coinciden.',
  'auth/user-not-found': 'El correo o la contraseña no coinciden.',
  'auth/invalid-email': 'Escribe un correo válido.',
  'auth/email-already-in-use':
    'Ya hay una cuenta con ese correo. Inicia sesión o recupera tu contraseña.',
  'auth/weak-password': 'Elige una contraseña más larga y difícil de adivinar.',
  'auth/password-does-not-meet-requirements':
    'Elige una contraseña más larga y difícil de adivinar.',
  'auth/too-many-requests': 'Hubo demasiados intentos. Espera unos minutos y prueba otra vez.',
  'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  'auth/operation-not-allowed': 'Esta forma de ingreso no está activada.',
  'auth/account-exists-with-different-credential':
    'Ya hay una cuenta con ese correo. Entra con tu contraseña.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permítela e inténtalo de nuevo.',
  'auth/unauthorized-domain':
    'Google no está autorizado en esta dirección. Entra con tu correo y contraseña.',
  'auth/network-request-failed': SIN_CONEXION,
  unavailable: SIN_CONEXION,
  'storage/retry-limit-exceeded': SIN_CONEXION,
  'storage/unauthorized': 'No se pudo guardar la foto. Prueba con otra.',
  'storage/unknown': 'No se pudo guardar la foto. Inténtalo de nuevo.',
  'foto/ilegible': 'No pudimos abrir una de las fotos. Prueba con otra.',
  'functions/unauthenticated': 'Inicia sesión de nuevo para hacer esto.',
  'functions/not-found': 'No encontramos ese trabajo.',
  'functions/internal': SIN_RESPUESTA,
  'functions/unavailable': SIN_RESPUESTA,
  'functions/deadline-exceeded': SIN_RESPUESTA,
  'functions/permission-denied': 'No tienes permiso para hacer esto.',
  'permission-denied': 'No tienes permiso para guardar o ver estos datos.',
};

const CANCELADOS = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]);

/** Con este código, functions/src explica el motivo en un texto para la persona. */
const CON_MOTIVO = 'functions/failed-precondition';

export function codigoDeError(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}

/** Texto para la persona. Es null si ella misma cerró la ventana de Google. */
export function mensajeDeError(error: unknown): string | null {
  const codigo = codigoDeError(error);
  if (CANCELADOS.has(codigo)) return null;
  if (codigo === CON_MOTIVO && error instanceof Error) return error.message;
  const mensaje = MENSAJES[codigo];
  if (!mensaje) console.error(error);
  return mensaje ?? 'Algo falló y no se completó la acción. Inténtalo de nuevo.';
}
