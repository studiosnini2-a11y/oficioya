import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

interface Props {
  uid: string;
  className?: string;
  children: ReactNode;
}

/** Lleva al perfil de una persona y recuerda desde dónde, para poder volver. */
export function EnlacePersona({ uid, className = '', children }: Props) {
  const { pathname, search } = useLocation();
  return (
    <Link
      to={`/personas/${uid}`}
      state={{ desde: pathname + search }}
      className={`underline underline-offset-2 ${className}`}
    >
      {children}
    </Link>
  );
}
