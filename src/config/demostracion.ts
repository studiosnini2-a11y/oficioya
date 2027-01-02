/**
 * true en la demo de internet (`oficioya-demo`). Ahí la app avisa que todo es
 * inventado y no deja elegir fotos de un carnet.
 */
export const esDemostracion = () => import.meta.env.VITE_ENTORNO === 'demostracion';
