import { Star } from 'lucide-react';
import type { Rol } from '../chats/partes.ts';
import type { Resumenes } from './tipos.ts';

const ROLES: [Rol, string][] = [
  ['trabajador', 'Como trabajador'],
  ['empleador', 'Como empleador'],
];

const promedioEnTexto = (promedio: number) =>
  promedio.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** El promedio de la persona en cada rol. Sin notas, lo dice: no inventa una. */
export function ResumenCalificaciones({ resumenes }: { resumenes: Resumenes }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      {ROLES.map(([rol, etiqueta]) => {
        const resumen = resumenes[rol];
        return (
          <div key={rol} className="rounded-xl border border-borde bg-white p-3">
            <dt className="text-sm text-suave">{etiqueta}</dt>
            {resumen ? (
              <dd>
                <span className="flex items-center gap-1 text-xl font-bold">
                  <Star aria-hidden className="size-5 fill-estrella text-estrella" />
                  {promedioEnTexto(resumen.promedio)}
                  <span className="sr-only"> de 5</span>
                </span>
                <span className="text-sm text-suave">
                  {resumen.cantidad === 1 ? '1 calificación' : `${resumen.cantidad} calificaciones`}
                </span>
              </dd>
            ) : (
              <dd className="font-medium">Sin calificaciones</dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}
