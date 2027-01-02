import { MUESTRAS } from './muestra.ts';
import { DOCUMENTOS, NOMBRE_DOCUMENTO } from './tipos.ts';

/** En la demo no se eligen fotos: así nadie sube un carnet de verdad. */
export function DocumentosDeMuestra() {
  return (
    <div className="flex flex-col gap-2">
      <p>En esta demostración no se suben carnets. Enviaremos estos dibujos:</p>
      <ul className="grid grid-cols-3 gap-2">
        {DOCUMENTOS.map((documento) => (
          <li key={documento} className="text-center text-sm text-suave">
            <img
              src={MUESTRAS[documento]}
              alt=""
              className="aspect-3/2 w-full rounded-lg bg-panel object-contain"
            />
            {NOMBRE_DOCUMENTO[documento]}
          </li>
        ))}
      </ul>
    </div>
  );
}
