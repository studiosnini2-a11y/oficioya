import { Link } from 'react-router';
import { Encabezado } from '../componentes/Encabezado.tsx';
import { Pagina } from '../componentes/Pagina.tsx';

export function PantallaNoEncontrada() {
  return (
    <Pagina>
      <Encabezado />
      <main className="py-6">
        <h1 className="text-2xl font-bold">No encontramos esta página</h1>
        <p className="mt-1 text-suave">Revisa la dirección o vuelve al inicio.</p>
        <Link
          to="/"
          className="mt-5 flex min-h-12 items-center justify-center rounded-lg bg-marca px-4 font-semibold text-white"
        >
          Ir al inicio
        </Link>
      </main>
    </Pagina>
  );
}
