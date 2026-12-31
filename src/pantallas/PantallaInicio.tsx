import { House, Wrench } from 'lucide-react';
import { Encabezado } from '../componentes/Encabezado.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { TarjetaModo } from '../componentes/TarjetaModo.tsx';

export function PantallaInicio() {
  return (
    <Pagina>
      <Encabezado />
      <main className="py-6">
        <h1 className="text-2xl font-bold">¿Qué quieres hacer hoy?</h1>
        <p className="mt-1 text-suave">Para cambiar de modo, vuelve a esta pantalla.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <TarjetaModo
            a="/trabajar"
            icono={Wrench}
            colorIcono="text-marca"
            titulo="Modo trabajar"
            descripcion="Postula a trabajos y chatea con quien los publica."
          />
          <TarjetaModo
            a="/contratar"
            icono={House}
            colorIcono="text-exito"
            titulo="Modo contratar"
            descripcion="Publica trabajos y encuentra a quien los haga."
          />
        </div>
      </main>
    </Pagina>
  );
}
