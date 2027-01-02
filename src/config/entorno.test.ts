import { describe, expect, it } from 'vitest';
import { ErrorDeConfiguracion, exigirAppCheck, leerEntorno } from './entorno.ts';

const local = {
  VITE_ENTORNO: 'local',
  VITE_FIREBASE_API_KEY: 'ficticia',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-prueba.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-prueba',
  VITE_FIREBASE_STORAGE_BUCKET: 'demo-prueba.appspot.com',
  VITE_FIREBASE_APP_ID: 'app',
};

describe('leerEntorno', () => {
  it('acepta la configuración local con un proyecto demo', () => {
    expect(leerEntorno(local).firebase.projectId).toBe('demo-prueba');
  });

  it('dice qué valor falta', () => {
    expect(() => leerEntorno({ ...local, VITE_FIREBASE_API_KEY: '' })).toThrow(
      'VITE_FIREBASE_API_KEY: falta este valor',
    );
    expect(() => leerEntorno({})).toThrow(ErrorDeConfiguracion);
  });

  it.each([
    ['local', 'oficioya-dev'],
    ['desarrollo', 'demo-prueba'],
    ['desarrollo', 'oficioya-cl'],
    ['produccion', 'demo-prueba'],
    ['produccion', 'oficioya-dev'],
    ['produccion', 'oficioya-cl'],
  ])('no deja que %s use el proyecto %s', (nombre, proyecto) => {
    expect(() =>
      leerEntorno({ ...local, VITE_ENTORNO: nombre, VITE_FIREBASE_PROJECT_ID: proyecto }),
    ).toThrow(ErrorDeConfiguracion);
  });

  it('acepta desarrollo con su proyecto', () => {
    const entorno = leerEntorno({
      ...local,
      VITE_ENTORNO: 'desarrollo',
      VITE_FIREBASE_PROJECT_ID: 'oficioya-dev',
    });
    expect(entorno.nombre).toBe('desarrollo');
  });

  it('no publica en internet sin App Check', () => {
    const desarrollo = {
      ...local,
      VITE_ENTORNO: 'desarrollo',
      VITE_FIREBASE_PROJECT_ID: 'oficioya-dev',
    };
    expect(() => exigirAppCheck(leerEntorno(local))).not.toThrow();
    expect(() => exigirAppCheck(leerEntorno(desarrollo))).toThrow('VITE_APPCHECK_CLAVE');
    expect(() => exigirAppCheck(leerEntorno({ ...desarrollo, VITE_APPCHECK_CLAVE: ' ' }))).toThrow();
    expect(() =>
      exigirAppCheck(leerEntorno({ ...desarrollo, VITE_APPCHECK_CLAVE: 'publica' })),
    ).not.toThrow();
  });
});
