# OficioYa

App chilena que conecta empleadores con trabajadores de oficios. La guía completa está en [OFICIOYA.md](OFICIOYA.md).

## Abrirla en tu computador (Windows)

Necesitas Node 24.12 o superior y Git. Abre **PowerShell** y ejecuta, línea por línea:

```
git clone https://github.com/studiosnini2-a11y/oficioya.git
cd oficioya
npm.cmd install
npm.cmd run dev:celular
```

Abre http://localhost:5173. Para detenerla, presiona `Ctrl + C`.

Este comando usa el proyecto `oficioya-dev` y necesita el archivo `.env.desarrollo` (ver Entornos).

## Abrirla en tu celular

Con el celular y el computador en el mismo wifi, usa el mismo comando y abre en el celular la dirección que aparece junto a `Network`. Si Windows pregunta, permite el acceso en redes privadas.

El ingreso con correo funciona de inmediato. Para usar Google desde el celular, agrega esa dirección sin `http://` ni `:5173` (por ejemplo `192.168.1.20`) en Firebase: **Authentication > Configuración > Dominios autorizados**. Si el wifi le cambia la dirección al computador, hay que agregar la nueva.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm.cmd run dev:celular` | Abre la app con `oficioya-dev`, en el computador y el celular |
| `npm.cmd run dev` | Abre la app en modo local. Necesita los emuladores abiertos en otra ventana |
| `npm.cmd run emuladores` | Inicia los emuladores de Firebase (panel en http://localhost:4000). Necesita Java 25 o superior |
| `npm.cmd run lint` | Revisa el estilo y errores comunes del código |
| `npm.cmd run build` | Revisa los tipos y compila |
| `npm.cmd test` | Pruebas de la app |
| `npm.cmd run test:reglas` | Pruebas de las reglas de seguridad. Necesita Java 25 o superior |
| `npm.cmd run publicar:reglas` | Publica las reglas de Firestore en `oficioya-dev`. La primera vez: `npx.cmd firebase login` |
| `npm.cmd run test:e2e` | Recorre la app en un navegador, con los emuladores. Necesita Java 25 o superior. La primera vez: `npx.cmd playwright install chromium` |
| `npm.cmd run revisar` | Ejecuta todo lo anterior, salvo el recorrido en navegador |

## Entornos

- `local`: usa `.env.development` y solo los emuladores.
- `desarrollo` y `produccion`: copia `.env.example` como `.env.desarrollo` o `.env.produccion` y completa los valores. Esos archivos no se suben a GitHub.
