interface Props {
  mensaje: string;
}

/** No depende de la navegación: también debe verse si la app no pudo iniciar. */
export function PantallaError({ mensaje }: Props) {
  return (
    <main
      role="alert"
      className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center p-6 text-center"
    >
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="mt-2 text-suave">{mensaje}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-5 min-h-12 rounded-lg bg-marca px-6 font-semibold text-white"
      >
        Volver a cargar
      </button>
    </main>
  );
}
