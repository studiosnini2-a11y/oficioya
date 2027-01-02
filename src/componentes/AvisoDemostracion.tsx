import { esDemostracion } from '../config/demostracion.ts';

/** Fijo en todas las pantallas de la demo de internet. */
export function AvisoDemostracion() {
  if (!esDemostracion()) return null;
  return (
    <p className="mb-2 rounded-lg border border-estrella bg-white px-3 py-1.5 text-center text-sm">
      <strong>Demostración:</strong> no escribas datos reales.
    </p>
  );
}
