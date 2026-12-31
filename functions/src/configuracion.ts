import { initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';

// Este archivo se importa primero: las funciones toman la región al definirse.
initializeApp();
// En Santiago, igual que los datos. El máximo de copias limita el gasto si algo falla.
setGlobalOptions({ region: 'southamerica-west1', maxInstances: 5 });
