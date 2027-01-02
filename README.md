# OficioYa

App chilena que conecta empleadores con trabajadores de oficios. La guía completa está en [OFICIOYA.md](OFICIOYA.md).

## Probarla en tu computador (Windows)

Necesitas Node 24.12 o superior, Java 25 o superior y Git. Abre **PowerShell** en la carpeta del proyecto y ejecuta, línea por línea:

```
npm.cmd install
npm.cmd run probar
```

Cuando aparezca `Local`, abre http://localhost:5173.

- Todo funciona dentro de tu computador, sin costo: cuentas, datos, fotos y servidor son **simulados**. Usa solo datos ficticios.
- Las cuentas de `oficioya-dev` no existen aquí: crea otras de prueba, por ejemplo `ana@example.com`.
- Para cerrar, escribe `q` y presiona Enter. Así se guardan los datos ficticios en la carpeta `.emulador` y siguen ahí la próxima vez. Si cierras la ventana de golpe, se pierde lo de esa sesión.
- Para partir de cero, borra la carpeta `.emulador`.

## Probarla en tu celular

Con el celular y el computador en el mismo wifi, usa el mismo comando y abre en el celular la dirección que aparece junto a `Network`. Si Windows pregunta, permite el acceso en redes privadas. Hazlo solo en un wifi de confianza.

## Usarla con el proyecto `oficioya-dev`

`npm.cmd run dev:celular` conecta con `oficioya-dev` y necesita el archivo `.env.desarrollo` (ver Entornos). Las fotos, verificar la identidad, aprobar publicaciones, postular, chatear, enviar ofertas, contratar, calificar, reclamar y cancelar un trabajo no funcionan ahí mientras el proyecto no tenga el plan Blaze. Lo demás de las etapas 2 a 5 necesita antes `npm.cmd run publicar:reglas`.

Para usar Google desde el celular, agrega la dirección de `Network` sin `http://` ni `:5173` (por ejemplo `192.168.1.20`) en Firebase: **Authentication > Configuración > Dominios autorizados**.

## Administrar publicaciones, identidades y reclamos

Cada trabajo u oficio, nuevo o editado, se muestra cuando alguien de la administración lo aprueba. El panel aparece en **Mi cuenta** solo para quien tiene permiso. Para probarlo, deja `npm.cmd run probar` abierto y, en otra ventana de PowerShell, ejecuta `npm.cmd run administrador correo@example.com` con el correo de una cuenta ya creada. Repítelo con cada cuenta que administre. Ese comando solo funciona con los datos simulados. Además, envía a revisión los oficios de prueba guardados antes de que existiera la aprobación.

Para publicar, postular o contratar, cada cuenta tiene que verificar su identidad en **Mi cuenta > Verificación de identidad**, y alguien la aprueba en **Administración: identidades**. Usa siempre datos inventados: el RUT `45.000.001-9` o `45.000.002-7` y fotos de cualquier cosa. Nunca un carnet real.

En un proyecto real, el permiso se da en la consola de Firebase: en Firestore, colección `admins`, crea un documento cuyo ID sea el UID de la persona. Para quitarlo, borra ese documento.

## Ver la demo en tu computador

La demo llena la app con 9 personas, 5 oficios y 9 trabajos inventados, con chats, ofertas, calificaciones y un reclamo. Con `npm.cmd run probar` abierto, ejecuta en otra ventana `npm.cmd run demo`. Al terminar muestra las cuentas y la contraseña, que queda guardada solo en tu computador, en `.env.demo`. Se puede repetir sin duplicar nada.

## Publicar la demo en internet

La demo vive en su propio proyecto, `oficioya-demo`, creado con la cuenta personal de quien es dueño de la app. Haz los pasos en orden y siempre con esa cuenta: la app se publica al final, cuando ya está protegida.

1. **Activar Blaze**, con una alerta de presupuesto de US$1 al mes. La alerta solo avisa, no corta el gasto.
2. **Límite de gasto:** en **Configuración > Uso y facturación > Detalles y configuración**, pon US$5 al mes a Cloud Functions. Al llegar, pausa el servidor, con unos minutos de retraso. No cubre Firestore ni Storage. Si aún no aparece Cloud Functions, hazlo después del paso 8.
3. **Firestore:** edición Standard, `southamerica-west1` (Santiago), modo de producción. La ubicación no se cambia después.
4. **Authentication:** activa Correo electrónico/contraseña y Google.
5. **Storage:** en `us-central1`, modo de producción. Solo `us-central1`, `us-east1` y `us-west1` tienen cuota gratis.
6. **App web:** registra `oficioya-demo-web`, sin Hosting, y copia su `firebaseConfig` a `.env.demostracion`. Son datos públicos: ese archivo sí se sube a GitHub.
7. **Configurar Storage.** En [Cloud Shell](https://shell.cloud.google.com), pega:
   ```
   git clone --depth 1 https://github.com/studiosnini2-a11y/oficioya && cd oficioya
   gcloud storage buckets update gs://oficioya-demo.firebasestorage.app --cors-file=configuracion/cors.json --lifecycle-file=configuracion/limpieza.json --clear-soft-delete
   ```
   Permite que la administración vea los documentos, borra los envíos a medias después de 30 días y hace que lo borrado no se pueda recuperar. Sin esto último, Google guarda 7 días cada foto borrada.
8. **Publicar reglas y servidor:** `npx.cmd firebase login` y luego `npm.cmd run publicar:servidor`. Si pregunta por permisos entre Storage y Firestore, responde `y`. Si pregunta cuántos días guardar las imágenes del servidor, acepta `1`. La primera vez puede fallar porque Google aún prepara los permisos: espera unos minutos y repite.
9. **Cargar los datos:** `npm.cmd run demo internet`. La primera vez pide dar el permiso de administración en la consola y repetir el comando.
10. **App Check.** Crea en Google Cloud una clave de reCAPTCHA Enterprise de tipo web, sin casilla, para `oficioya-demo.web.app` y `oficioya-demo.firebaseapp.com`. Regístrala en Firebase, **Seguridad > App Check**, y ponla en `.env.demostracion` como `VITE_APPCHECK_CLAVE`. Es pública, no es un secreto.
11. **Exigir App Check en el servidor:** borra la línea `EXIGIR_APP_CHECK=no` de `functions/.env.demostracion` y repite `npm.cmd run publicar:servidor`.
12. **Publicar la app:** `npm.cmd run publicar:app`. Queda en https://oficioya-demo.web.app.
13. **Exigir App Check en Firestore, Storage y Authentication**, en la misma pantalla del paso 10, cuando la app ya funcione. Desde ahí, `npm.cmd run demo internet` deja de funcionar.

Para sacarla de internet: `npx.cmd firebase hosting:disable --project demostracion`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm.cmd run probar` | Abre la app con todo simulado, en el computador y el celular. Necesita Java 25 o superior |
| `npm.cmd run administrador correo@example.com` | Con `probar` abierto en otra ventana, permite a esa cuenta de prueba revisar publicaciones e identidades y resolver reclamos |
| `npm.cmd run demo` | Con `probar` abierto en otra ventana, llena la app con datos inventados. Con `internet` al final, lo hace en `oficioya-demo` |
| `npm.cmd run publicar:servidor` | Publica las reglas, los índices y el servidor en `oficioya-demo`. Necesita Blaze |
| `npm.cmd run publicar:app` | Publica la app en internet. Se niega si falta App Check |
| `npm.cmd run dev:celular` | Abre la app con `oficioya-dev`, en el computador y el celular |
| `npm.cmd run dev` | Abre la app en modo local. Necesita los emuladores abiertos en otra ventana |
| `npm.cmd run emuladores` | Inicia los emuladores de Firebase (panel en http://localhost:4000). Necesita Java 25 o superior |
| `npm.cmd run lint` | Revisa el estilo y errores comunes del código |
| `npm.cmd run build` | Revisa los tipos y compila |
| `npm.cmd test` | Pruebas de la app |
| `npm.cmd run test:reglas` | Pruebas de las reglas de seguridad. Necesita Java 25 o superior |
| `npm.cmd run test:servidor` | Pruebas de las funciones del servidor. Necesita Java 25 o superior |
| `npm.cmd run publicar:reglas` | Publica las reglas e índices de Firestore en `oficioya-dev`. La primera vez: `npx.cmd firebase login` |
| `npm.cmd run test:e2e` | Recorre la app en un navegador, con los emuladores. Necesita Java 25 o superior. La primera vez: `npx.cmd playwright install chromium` |
| `npm.cmd run revisar` | Ejecuta todo lo anterior, salvo el recorrido en navegador |

## Entornos

- `local`: usa `.env.development` y solo los emuladores.
- `desarrollo` y `produccion`: copia `.env.example` como `.env.desarrollo` o `.env.produccion` y completa los valores. Esos archivos no se suben a GitHub.
- `demostracion`: la demo en internet, con datos inventados. Su archivo `.env.demostracion` sí se sube, porque solo tiene la configuración web, que es pública.
