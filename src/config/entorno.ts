import { z } from 'zod';

/** Proyecto antiguo del prototipo. La app nueva no debe conectarse a él. */
const PROYECTO_PROTOTIPO = 'oficioya-cl';

/** Cada proyecto tiene un solo uso. Los mismos nombres en .firebaserc. */
const PROYECTOS: Record<string, NombreEntorno> = {
  'oficioya-dev': 'desarrollo',
  'oficioya-demo': 'demostracion',
};

const obligatorio = z.string({ error: 'falta este valor' }).trim().min(1, 'falta este valor');

const esquema = z.object({
  VITE_ENTORNO: z.enum(['local', 'desarrollo', 'demostracion', 'produccion'], {
    error: 'debe ser local, desarrollo, demostracion o produccion',
  }),
  VITE_FIREBASE_API_KEY: obligatorio,
  VITE_FIREBASE_AUTH_DOMAIN: obligatorio,
  VITE_FIREBASE_PROJECT_ID: obligatorio,
  VITE_FIREBASE_STORAGE_BUCKET: obligatorio,
  VITE_FIREBASE_APP_ID: obligatorio,
  /** Clave pública de reCAPTCHA, para App Check. Obligatoria al publicar. */
  VITE_APPCHECK_CLAVE: z.string().trim().optional(),
});

export type NombreEntorno = z.infer<typeof esquema>['VITE_ENTORNO'];

export interface Entorno {
  nombre: NombreEntorno;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    appId: string;
  };
  /** null si no se usa App Check. */
  claveAppCheck: string | null;
}

export class ErrorDeConfiguracion extends Error {
  override name = 'ErrorDeConfiguracion';
}

/**
 * Lee y valida la configuración. Se detiene si falta un dato o si un entorno
 * apunta al proyecto de otro, para no mezclar pruebas con datos reales.
 */
export function leerEntorno(variables: Record<string, unknown>): Entorno {
  const resultado = esquema.safeParse(variables);
  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => `${problema.path.join('.')}: ${problema.message}`)
      .join('\n');
    throw new ErrorDeConfiguracion(`Configuración incompleta.\n${detalle}`);
  }

  const datos = resultado.data;
  const nombre = datos.VITE_ENTORNO;
  const projectId = datos.VITE_FIREBASE_PROJECT_ID;
  const esDemo = projectId.startsWith('demo-');

  if (projectId === PROYECTO_PROTOTIPO) {
    throw new ErrorDeConfiguracion(
      `El proyecto ${PROYECTO_PROTOTIPO} es del prototipo y no se debe usar.`,
    );
  }
  if (nombre === 'local' && !esDemo) {
    throw new ErrorDeConfiguracion(
      'El entorno local solo puede usar un proyecto de emulador (nombre que empieza con "demo-").',
    );
  }
  if (nombre !== 'local' && esDemo) {
    throw new ErrorDeConfiguracion(`El entorno ${nombre} necesita un proyecto Firebase real.`);
  }
  const duenio = PROYECTOS[projectId];
  if (duenio && duenio !== nombre) {
    throw new ErrorDeConfiguracion(`El proyecto ${projectId} es de ${duenio}, no de ${nombre}.`);
  }

  return {
    nombre,
    firebase: {
      apiKey: datos.VITE_FIREBASE_API_KEY,
      authDomain: datos.VITE_FIREBASE_AUTH_DOMAIN,
      projectId,
      storageBucket: datos.VITE_FIREBASE_STORAGE_BUCKET,
      appId: datos.VITE_FIREBASE_APP_ID,
    },
    claveAppCheck: datos.VITE_APPCHECK_CLAVE || null,
  };
}

/** Nada se publica en internet sin App Check. */
export function exigirAppCheck({ nombre, claveAppCheck }: Entorno) {
  if (nombre === 'local' || claveAppCheck) return;
  throw new ErrorDeConfiguracion(
    `Falta VITE_APPCHECK_CLAVE en .env.${nombre}. Sin esa protección no se publica la app.`,
  );
}
