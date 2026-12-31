import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Aviso } from '../componentes/Aviso.tsx';
import { Boton } from '../componentes/Boton.tsx';
import { Campo } from '../componentes/Campo.tsx';
import { Pagina } from '../componentes/Pagina.tsx';
import { useSesion } from '../cuentas/contexto.ts';
import {
  esquemaIngreso,
  esquemaRegistro,
  validarFormulario,
  type ErroresCampos,
} from '../cuentas/esquemas.ts';
import { useEnvio } from '../cuentas/useEnvio.ts';

interface Props {
  modo: 'ingreso' | 'registro';
}

const TEXTOS = {
  ingreso: {
    titulo: 'Iniciar sesión',
    boton: 'Entrar a mi cuenta',
    pregunta: '¿No tienes cuenta?',
    otro: { a: '/registro', etiqueta: 'Crear cuenta' },
  },
  registro: {
    titulo: 'Crear cuenta',
    boton: 'Registrarme',
    pregunta: '¿Ya tienes cuenta?',
    otro: { a: '/ingresar', etiqueta: 'Iniciar sesión' },
  },
};

export function PantallaIngresar({ modo }: Props) {
  const { estado, acceso, mirarComoInvitado } = useSesion();
  const { enviando, error, enviar } = useEnvio();
  const [errores, setErrores] = useState<ErroresCampos>({});
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const textos = TEXTOS[modo];

  if (estado.tipo === 'activa') {
    const destino = (ubicacion.state as { volverA?: string } | null)?.volverA ?? '/';
    return <Navigate to={destino} replace />;
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const esquema = modo === 'registro' ? esquemaRegistro : esquemaIngreso;
    const validacion = validarFormulario(esquema, new FormData(evento.currentTarget));
    setErrores(validacion.ok ? {} : validacion.errores);
    if (!validacion.ok) return;
    const { correo, clave } = validacion.datos;
    await enviar(() =>
      modo === 'registro' ? acceso.registrar(correo, clave) : acceso.ingresar(correo, clave),
    );
  }

  return (
    <Pagina>
      <main className="m-auto w-full max-w-sm py-6">
        <p className="text-center text-2xl font-bold text-marca">OficioYa</p>
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-borde bg-white p-5">
          <h1 className="text-xl font-bold">{textos.titulo}</h1>
          <form noValidate onSubmit={alEnviar} className="flex flex-col gap-4">
            <Campo
              nombre="correo"
              etiqueta="Correo electrónico"
              error={errores.correo}
              type="email"
              autoComplete="email"
            />
            <Campo
              nombre="clave"
              etiqueta="Contraseña"
              ayuda={modo === 'registro' ? 'Al menos 8 caracteres.' : undefined}
              error={errores.clave}
              type="password"
              autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
            />
            {error && <Aviso tipo="error">{error}</Aviso>}
            <Boton type="submit" disabled={enviando}>
              {enviando ? 'Conectando…' : textos.boton}
            </Boton>
          </form>
          {modo === 'ingreso' && (
            <Link
              to="/recuperar"
              className="flex min-h-11 items-center justify-center text-marca underline"
            >
              Olvidé mi contraseña
            </Link>
          )}
          <Boton
            variante="secundario"
            disabled={enviando}
            onClick={() => enviar(acceso.ingresarConGoogle)}
          >
            Continuar con Google
          </Boton>
        </div>
        <p className="mt-3 flex min-h-11 items-center justify-center gap-1.5">
          {textos.pregunta}
          <Link
            to={textos.otro.a}
            state={ubicacion.state}
            replace
            className="flex min-h-11 items-center font-semibold text-marca underline"
          >
            {textos.otro.etiqueta}
          </Link>
        </p>
        <button
          type="button"
          onClick={() => {
            mirarComoInvitado();
            navegar('/');
          }}
          className="flex min-h-11 w-full items-center justify-center text-suave underline"
        >
          Mirar como invitado
        </button>
      </main>
    </Pagina>
  );
}
