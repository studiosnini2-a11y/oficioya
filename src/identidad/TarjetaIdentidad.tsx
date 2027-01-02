import type { ReactNode } from 'react';
import { EnlacePersona } from '../calificaciones/EnlacePersona.tsx';
import { formatoFecha } from '../publicaciones/formato.ts';
import { FotoRevision } from './FotoRevision.tsx';
import { mostrarRut } from './rut.ts';
import { DOCUMENTOS, type Identidad } from './tipos.ts';

interface Props {
  identidad: Identidad;
  acciones: ReactNode;
}

export function TarjetaIdentidad({ identidad, acciones }: Props) {
  const { id, nombre, rut, status, motivoRevision, enviadoEn } = identidad;
  return (
    <article
      aria-label={nombre}
      className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-4"
    >
      <div>
        <h2 className="text-lg font-semibold wrap-anywhere">
          <EnlacePersona uid={id}>{nombre}</EnlacePersona>
        </h2>
        <p className="font-medium">RUT {mostrarRut(rut)}</p>
        <p className="text-sm text-suave">Enviado el {formatoFecha(enviadoEn)}</p>
      </div>
      {status === 'PENDING' && (
        <div className="grid grid-cols-3 gap-2">
          {DOCUMENTOS.map((documento) => (
            <FotoRevision key={documento} identidad={identidad} documento={documento} />
          ))}
        </div>
      )}
      {motivoRevision && (
        <p className="rounded-lg bg-error-claro px-3 py-2 text-sm text-error whitespace-pre-line wrap-anywhere">
          <span className="font-semibold">Motivo:</span> {motivoRevision}
        </p>
      )}
      {acciones && <div className="flex gap-2">{acciones}</div>}
    </article>
  );
}
