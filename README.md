# OficioYa

App chilena que conecta empleadores con trabajadores de oficios. La guía completa está en [OFICIOYA.md](OFICIOYA.md).

## Abrirla en tu computador (Windows)

Necesitas Node 24.12 o superior y Git. Abre **PowerShell** y ejecuta, línea por línea:

```
git clone https://github.com/studiosnini2-a11y/oficioya.git
cd oficioya
npm.cmd install
npm.cmd run dev
```

Abre http://localhost:5173. Para detenerla, presiona `Ctrl + C`.

## Abrirla en tu celular

Con el celular y el computador en el mismo wifi:

```
npm.cmd run dev:celular
```

Abre en el celular la dirección que aparece junto a `Network`. Si Windows pregunta, permite el acceso en redes privadas.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm.cmd run dev` | Abre la app en modo local |
| `npm.cmd run emuladores` | Inicia los emuladores de Firebase (panel en http://localhost:4000). Necesita Java 25 o superior |
| `npm.cmd run lint` | Revisa el estilo y errores comunes del código |
| `npm.cmd run build` | Revisa los tipos y compila |
| `npm.cmd test` | Pruebas de la app |
| `npm.cmd run test:reglas` | Pruebas de las reglas de seguridad. Necesita Java 25 o superior |
| `npm.cmd run test:e2e` | Recorre la app en un navegador. La primera vez: `npx.cmd playwright install chromium` |
| `npm.cmd run revisar` | Ejecuta todo lo anterior, salvo el recorrido en navegador |

## Entornos

- `local`: usa `.env.development` y solo los emuladores.
- `desarrollo` y `produccion`: copia `.env.example` como `.env.desarrollo` o `.env.produccion` y completa los valores. Esos archivos no se suben a GitHub.
