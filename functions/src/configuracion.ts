import { initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';

// Este archivo se importa primero: las funciones toman la región al definirse.
initializeApp();
setGlobalOptions({
  // En Santiago, igual que los datos.
  region: 'southamerica-west1',
  // El máximo de copias limita el gasto si algo falla.
  maxInstances: 5,
  // Solo atiende a la app, no a robots. Los emuladores no tienen App Check, y el
  // archivo .env.<proyecto> lo puede apagar mientras se cargan los datos de la demo.
  enforceAppCheck:
    process.env.FUNCTIONS_EMULATOR !== 'true' && process.env.EXIGIR_APP_CHECK !== 'no',
});
