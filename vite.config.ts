import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { leerEntorno } from './src/config/entorno.ts';

export default defineConfig(({ command, mode }) => {
  // Si falta configuración, la compilación se detiene con un mensaje claro.
  if (command === 'build') {
    leerEntorno(loadEnv(mode, process.cwd(), 'VITE_'));
  }

  return {
    plugins: [react(), tailwindcss()],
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
            include: ['tests/reglas/**/*.test.ts'],
          },
        },
      ],
    },
  };
});
