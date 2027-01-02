import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { exigirAppCheck, leerEntorno } from './src/config/entorno.ts';
import emuladores from './firebase.json' with { type: 'json' };

/** Rutas que usa Firebase y el emulador que las atiende. */
const { auth, firestore, storage, functions } = emuladores.emulators;
const RUTAS_EMULADORES = {
  '/identitytoolkit.googleapis.com/': auth.port,
  '/securetoken.googleapis.com/': auth.port,
  '/emulator/': auth.port,
  '/google.firestore.v1.Firestore/': firestore.port,
  '/v1/projects/': firestore.port,
  '/v0/b/': storage.port,
  '/demo-oficioya/': functions.port,
};

export default defineConfig(({ command, mode }) => {
  // Si falta configuración, la compilación se detiene con un mensaje claro.
  if (command === 'build') {
    exigirAppCheck(leerEntorno(loadEnv(mode, process.cwd(), 'VITE_')));
  }

  // Solo en modo local: el celular llega a los emuladores por el puerto de la app.
  const proxy =
    mode === 'development'
      ? Object.fromEntries(
          Object.entries(RUTAS_EMULADORES).map(([ruta, puerto]) => [
            ruta,
            `http://127.0.0.1:${puerto}`,
          ]),
        )
      : {};

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'app',
            environment: 'jsdom',
            include: ['src/**/*.test.{ts,tsx}'],
            setupFiles: ['src/pruebas/preparar.ts'],
          },
        },
        {
          extends: true,
          test: {
            name: 'reglas',
            environment: 'node',
            // El emulador de Storage guarda un solo juego de reglas: dos archivos a la vez se lo pisan.
            fileParallelism: false,
            include: ['tests/reglas/**/*.test.ts'],
          },
        },
        {
          extends: true,
          test: {
            name: 'servidor',
            environment: 'node',
            include: ['tests/servidor/**/*.test.ts'],
            testTimeout: 60_000,
          },
        },
      ],
    },
  };
});
