# OficioYa: guía del proyecto

Documento de referencia. El archivo .tsx original es el **prototipo**: sirve para ver pantallas, textos y flujo, no como base de código.

## 1. Qué es

App chilena que conecta a personas que necesitan un trabajo (empleadores) con trabajadores de oficios (gasfitería, electricidad, jardinería, pintura, aseo, carpintería, cerrajería, mudanzas). Una misma cuenta puede usar ambos modos. OficioYa cobra 10% de comisión.

## 2. Flujo principal

1. El empleador publica un trabajo (título, categoría, comuna, presupuesto, fecha, fotos), que se muestra cuando la administración lo aprueba, o contrata directo a un trabajador publicado.
2. El trabajador postula y se abre un chat entre ambos.
3. El empleador envía una oferta formal en el chat.
4. El trabajador la acepta o la rechaza.
5. Se hace el trabajo y ambos lo marcan como realizado.
6. El empleador paga o libera el pago. Un reclamo abierto lo detiene.
7. Ambos se califican de 1 a 5 estrellas.

### Estados del trabajo

`PENDING_REVIEW` -> `OPEN` -> `IN_PROGRESS` -> `PENDING_RELEASE` -> `COMPLETED`

Además: `CANCELLED` (nuevo) y `DISPUTED` (nuevo, reemplaza al campo `disputed`).

Una contratación directa parte como `DIRECT_OFFER` (nuevo), visible solo para las dos partes.

### Aprobación de publicaciones

Trabajos y oficios usan los mismos estados. Solo `OPEN` es público.

| Estado | En pantalla | Quién lo ve | Qué puede hacer su dueño |
|---|---|---|---|
| `PENDING_REVIEW` | En revisión | dueño y administración | editar; cancelar el trabajo o borrar el oficio |
| `OPEN` | Publicado | cualquiera | lo mismo; al editar vuelve a `PENDING_REVIEW` |
| `REJECTED` | Rechazado, con motivo | dueño y administración | corregir y enviar de nuevo, cancelar o borrar |
| `TAKEN_DOWN` | Dado de baja, con motivo | dueño y administración | nada en un trabajo; borrar un oficio. Es definitivo |

- Con un trabajo en revisión o rechazado, los chats que ya existían siguen abiertos, pero no se puede postular, ofertar ni aceptar.
- Al dar de baja un trabajo, sus chats se cierran con un aviso.
- Un trabajo con acuerdo no se da de baja, porque ya no es público: se cancela o se reclama.
- La contratación directa no se revisa, porque nunca es pública, pero solo se puede contratar desde un oficio en `OPEN`.

### Identidad

Cualquiera se registra y mira. Para publicar, editar, postular, ofertar, contratar o aceptar una oferta hay que tener la identidad verificada, y la otra parte también.

| Estado | En pantalla | Qué puede hacer la persona |
|---|---|---|
| sin envío | Formulario | enviar RUT, carnet por ambos lados y selfie |
| `PENDING` | En revisión | esperar |
| `APPROVED` | Identidad verificada | todo; su nombre ya no cambia |
| `REJECTED` | No quedó verificada, con motivo | corregir y enviar de nuevo |

- Al aprobar o rechazar, las fotos se borran. Quedan el RUT, el resultado, la fecha y quién decidió.
- Un RUT verifica una sola cuenta. La app revisa que el RUT sea válido, no de quién es: eso lo compara la administración con el carnet.
- La administración puede quitar una verificación, con motivo. Lo ya publicado se sigue viendo, pero nadie puede postular ni contratar ahí.
- Lo que ya estaba en curso no se corta: sus chats siguen y se puede terminar, cancelar, reclamar y calificar.

Un trabajo aceptado se puede cancelar mientras nadie lo marque como realizado. Un reclamo lo deja en `DISPUTED` hasta que la administración decide si queda `COMPLETED` o `CANCELLED`, y quién puede calificar: ambos, solo una parte o ninguno.

Mientras la app no maneje pagos, `PENDING_RELEASE` no se usa: cuando ambos marcan realizado, el trabajo pasa de `IN_PROGRESS` a `COMPLETED`.

## 3. Funciones que se conservan

- Registro con correo y con Google; modo invitado de solo lectura
- Inicio con "Modo trabajar" y "Modo contratar"
- Búsqueda y filtro por oficio y comuna
- Publicar trabajos con fecha y hasta 3 fotos
- Publicar oficios, con portafolio de hasta 6 fotos
- Chat con fotos, no leídos, y vista por persona o por trabajo
- "Ver publicación" en ventana emergente y fotos ampliables
- Verificación de identidad: RUT, carnet por ambos lados y selfie
- Reclamos, calificaciones, perfil, billetera y aviso de trabajos nuevos
- Diseño: azul #16307A, verde #047857, fondo #F1F4F9, letra Figtree, pensado primero para celular

## 4. Problemas del prototipo

### Críticos

| # | Problema | Efecto | Solución |
|---|---|---|---|
| 1 | Hay 59 nombres usados y nunca definidos (`toastMsg`, `showToast`, `userProfileData`, `searchQuery`, `jobTitle`, `reviewContext`, `readPhotos`, etc.) | La app se cae al entrar, después del login | Rehacer por componentes, con TypeScript estricto |
| 2 | En el chat, `isEmployerInChat` es verdadero para ambos cuando ya se envió una oferta | Al trabajador le aparecen botones del empleador, incluso el de liberar pago | Definir el rol solo comparando `clientId` y `workerId` con el usuario |
| 3 | El pago es simulado: solo cambia `escrowPaid` a verdadero desde el navegador | No se mueve dinero y el estado se podría falsificar | Pasarela real, confirmada por el servidor |
| 4 | La app descarga las colecciones completas de `chats` y `jobs` y filtra en pantalla | Si las reglas lo permiten, cualquiera lee chats ajenos; si no, la consulta falla. También sube el costo | Consultas por participante y reglas de seguridad |
| 5 | Las calificaciones nunca se guardan en la base de datos | Se pierden al recargar | Colección `reviews`, promedio calculado en el servidor |
| 6 | Sin conexión a Firebase Auth, el login deja entrar con cualquier correo y clave | Sesiones falsas | Mostrar un error y no dejar entrar |

### Importantes

| # | Problema | Solución |
|---|---|---|
| 7 | "Postulado · Abrir chat" vuelve a intentar postular: avisa "Ya postulaste" y no abre el chat | Que abra el chat existente |
| 8 | La contratación directa queda `OPEN` y aparece como oferta pública para otros trabajadores; además, el empleador no puede eliminarla | Estado `DIRECT_OFFER` y opción de cancelar |
| 9 | Con varios postulantes se usa el primer chat del trabajo, que puede ser de otra persona. Retirarse también altera en pantalla los chats ajenos y borra al trabajador asignado | Un chat por par trabajo + trabajador, con ID fijo |
| 10 | Los mensajes van en una lista dentro del documento del chat, con fotos incluidas | Se pisan mensajes simultáneos y se llega al límite de 1 MB de Firestore. Usar subcolección `messages` y fotos en Storage |
| 11 | Los avisos de pago liberado y de postulación retirada no se guardan como mensajes; "leído" tampoco se guarda al abrir un chat | Guardarlos |
| 12 | Postular y marcar realizado reescriben el trabajo completo | Transacciones o funciones de servidor que cambien solo lo necesario |
| 13 | Se reconoce a personas por su nombre cuando falta el ID, y el perfil de la contraparte se busca por nombre | Usar siempre el ID (los homónimos se confunden) |
| 14 | Los errores al guardar solo van a la consola y la pantalla muestra éxito | Mostrar éxito únicamente si se guardó |
| 15 | Los interruptores de Configuración no tienen botón para guardar | Guardar al cambiarlos |
| 16 | El bloqueo de pago por reclamo solo existe en pantalla | Validarlo en el servidor |
| 17 | No hay forma de revisar identidades ni resolver reclamos | Panel de administración |
| 18 | No se pueden editar ni borrar oficios; no hay "olvidé mi contraseña" | Agregarlos |
| 19 | Montos inventados por defecto ($25.000, $35.000) y sin validar negativos | Monto obligatorio, entero y con mínimo |
| 20 | Todo está en un archivo de 7.000 líneas con estilos repetidos | Separar por funciones |

Nota: la `apiKey` web de Firebase no es una contraseña y puede verse en el navegador. Lo que protege los datos son las reglas de seguridad. Conviene restringirla por dominio.

## 5. Arquitectura propuesta

- **Pantallas:** React + TypeScript estricto + Vite, React Router, Tailwind
- **Backend:** Firebase (Auth, Firestore, Storage, Cloud Functions, App Check)
- **Validación:** Zod, compartida entre pantalla y servidor
- **Pruebas:** Vitest, emuladores de Firebase y Playwright para el flujo completo
- **Entornos:** un proyecto Firebase de desarrollo separado del de producción

Cloud Functions y Storage requieren el plan Blaze de Firebase, de pago por uso. Configurar alertas de presupuesto antes de activarlo. Los emuladores no lo necesitan.

Los datos se guardan en Santiago (`southamerica-west1`). La ubicación no se puede cambiar después de crear la base. En esa región, Cloud Functions solo admite 2nd gen.

| Entorno | Proyecto Firebase | Para qué |
|---|---|---|
| `local` | `demo-oficioya` (solo emuladores) | programar y probar con datos ficticios |
| `desarrollo` | `oficioya-dev` | probar en internet con cuentas de prueba |
| `demostracion` | `oficioya-demo` (por crear, con la cuenta personal de Nini) | mostrar la app con datos inventados |
| `produccion` | por crear en la etapa 8 | personas reales |

El proyecto `oficioya-cl` era del prototipo: la app nueva se niega a usarlo.

### Datos

| Colección | Contenido | Quién lee |
|---|---|---|
| `users/{uid}` | nombre, comuna, foto, promedio como trabajador y como empleador, verificado | usuarios con sesión, de a un perfil (el nombre también se ve en lo que publica) |
| `private/{uid}` | teléfono, preferencias | solo el dueño |
| `services/{id}` | oficio y su estado de revisión | público si está `OPEN`; si no, dueño y administración |
| `jobs/{id}` | trabajo, partes, estado, monto | público si está `OPEN`; si no, las partes. Administración, lo que revisa y los reclamos abiertos |
| `jobs/{id}/proposals/{workerId}` | postulación | empleador y ese trabajador |
| `chats/{jobId_workerId}` | participantes, último mensaje, no leídos, última oferta, quién marcó realizado, quién puede calificar tras un reclamo y quién calificó | participantes; administración, solo con un reclamo abierto |
| `chats/{id}/messages/{id}` | texto, ruta de la foto, tipo, fecha | igual que su chat |
| `payments/{id}` | monto, comisión, estado, ID de la pasarela | las partes; escribe solo el servidor |
| `reviews/{jobId_autorId}` | nota de 1 a 5 y comentario | público |
| `disputes/{jobId}` | reclamo y resolución, uno por trabajo | las partes y administración |
| `admins/{uid}` | quién administra | cada persona, solo el suyo; se escribe solo desde la consola de Firebase |
| `identity/{uid}` | RUT, estado, motivo y autorización; uno por persona | dueño y administración |

### Solo en el servidor

Aprobar, rechazar y dar de baja publicaciones, postular, retirar la postulación, contratar directo, enviar, aceptar o rechazar una oferta, marcar realizado, cancelar un trabajo en curso, confirmar o liberar pagos, abrir y resolver reclamos, calificar, y recibir, aprobar o rechazar identidades. El navegador nunca cambia `status`, montos pagados, promedios ni `verified`.

Al publicar o editar un trabajo o un oficio, el navegador lo guarda y las reglas solo aceptan `PENDING_REVIEW`. Todo otro cambio de estado, también aprobar y cancelar, lo hace el servidor.

### Fotos en Storage

| Carpeta | Quién las ve |
|---|---|
| `perfiles/{uid}/{foto}` | personas con sesión |
| `trabajos/{uid}/{jobId}/{foto}` | cualquiera si el trabajo está `OPEN`; si no, las partes. Administración, lo que revisa y los reclamos abiertos |
| `oficios/{uid}/{serviceId}/{foto}` | cualquiera si el oficio está `OPEN`; si no, dueño y administración |
| `identidades/{uid}/{envioId}/{documento}` | administración, solo mientras está en revisión; después se borran. Las guarda y las borra el servidor |
| `chats/{jobId_workerId}/{uid}/{foto}` | los dos participantes y, con un reclamo abierto, administración; no se borran |

En Firestore se guarda solo el ID de cada foto. Una foto que está en una publicación no se puede borrar ni reemplazar desde el navegador: así nadie la cambia después de la aprobación.

## 6. Plan por etapas

Cada etapa termina funcionando y probada antes de pasar a la siguiente.

| Etapa | Contenido | Lista cuando |
|---|---|---|
| 0. Base | Proyecto, entornos, emuladores, navegación, diseño | Abre en el celular y compila sin errores |
| 1. Cuentas | Registro, Google, recuperar clave, perfil | Los datos siguen ahí al recargar |
| 2. Trabajos y oficios | Publicar, editar, cancelar, buscar, fotos | Otra cuenta los ve y los filtra |
| 3. Postulación y chat | Postular, retirar, mensajes, fotos, no leídos | Dos cuentas chatean; una tercera no puede leer |
| 4. Oferta y avance | Oferta, aceptar, rechazar, marcar realizado | Dos trabajadores no pueden tomar el mismo trabajo |
| 5. Calificaciones y reclamos | Estrellas, promedio, reclamos, panel de administración | La nota persiste y no se puede repetir |
| 5b. Aprobación | Aprobar, rechazar y dar de baja publicaciones | Nada se muestra sin aprobación |
| 6. Identidad | RUT, documentos, revisión manual; exigida antes de publicar, postular o contratar | Solo administración ve los documentos y nadie sin verificar trata con otros |
| 7. Pagos | Pasarela en modo prueba y luego real | Cada pago cuadra con la pasarela |
| 8. Lanzamiento | Términos, privacidad, respaldos, monitoreo, piloto | Piloto en una comuna sin errores graves |

**Primera versión útil: etapas 0 a 5, sin pagos dentro de la app.** Las partes acuerdan el pago por fuera y la app no debe decir que retiene dinero. Permite validar la idea antes de asumir lo más complejo.

## 7. Decisiones pendientes

1. **Pagos.** Mercado Pago ofrece en Chile división automática entre vendedor y marketplace. Dividir un pago no equivale a retenerlo hasta terminar el trabajo: hay que confirmar con la pasarela si permite esa retención y revisar con un abogado las implicancias de custodiar dinero ajeno.
2. **Comisión.** Decidir quién absorbe la tarifa de la pasarela, que es aparte del 10%.
3. **Datos personales.** Carnet, RUT y selfies exigen cuidado especial. Revisar la Ley 21.719 con un abogado: base legal, plazo de conservación y eliminación. Pedir el consentimiento de foto de perfil separado del de verificación (hecho: la selfie nunca es foto de perfil). La ley rige desde el 15-10-2027, porque la Ley 21.855 la postergó. Falta definir cuánto se guarda el RUT, cómo pide alguien que se borre y si la autorización escrita en la app es suficiente. **No pedir documentos reales antes de esa revisión.**
4. **Impuestos.** Consultar con un contador las boletas de los trabajadores y la factura por comisión.
5. **Electricidad y gas.** Definir si se exigirá certificación SEC para esos trabajos.
6. **Comunas.** El prototipo incluye solo 8. Definir dónde parte el piloto.

## 8. Registro de avance

Actualizar al final de cada chat.

- **Etapa actual:** 6 (identidad), terminada. Las etapas 0 a 6 están probadas por Nini. La demo en internet está preparada y sin publicar: falta crear y configurar `oficioya-demo`
- **Terminado:**
  - Etapa 0 (base), probada por Nini en su celular el 31-12-2026
  - Etapa 1 (cuentas), probada por Nini en `oficioya-dev` el 31-12-2026 con dos cuentas, en computador y celular. Las reglas ya están publicadas ahí:
    - Registro e ingreso con correo, recuperar contraseña y cerrar sesión
    - Ingreso con Google, que se prueba a mano con una cuenta real
    - Modo invitado: solo mira; las secciones personales piden iniciar sesión
    - Perfil con nombre, comuna y teléfono. Los datos siguen ahí al recargar
    - Reglas de `users` y `private`, con pruebas
  - Etapa 2 (trabajos y oficios), probada por Nini el 31-12-2026 con dos cuentas y los emuladores, en su computador con Windows y en su celular. No está publicada en `oficioya-dev`:
    - Trabajos: publicar, editar y cancelar, con monto obligatorio, fecha opcional y hasta 3 fotos
    - Oficios: publicar, editar y borrar, con tarifa base y hasta 6 fotos
    - Ofertas y Buscar trabajadores, con filtro por oficio y comuna, de a 20 resultados
    - Foto de perfil opcional
    - Servidor (`functions/`): cancelar trabajos, llevar el nombre y la foto nuevos a lo publicado y borrar fotos que ya no se usan
    - Reglas de `jobs`, `services` y Storage, con pruebas. El resto sigue cerrado
    - `npm.cmd run probar`: abre la app con todo simulado en el computador y el celular, sin costo
  - Etapa 3 (postulación y chat), probada por Nini el 31-12-2026 con dos cuentas y los emuladores. No está publicada en `oficioya-dev`:
    - Postular abre el chat; si ya se postuló, abre el mismo. Nadie puede postular a su propio trabajo
    - Retirar la postulación, con aviso en el chat, y volver a postular mientras el trabajo siga publicado
    - Un chat por trabajo y trabajador, al instante, con texto y fotos, "Ver publicación" y no leídos guardados
    - Lista de chats por persona o por trabajo, "Ver postulantes" en cada trabajo y "Mis trabajos" del trabajador con sus postulaciones
    - Al cancelar un trabajo, el servidor avisa en sus chats
    - Reglas de `proposals`, `chats`, `messages` y fotos de chat, con pruebas: una tercera persona no puede leer ni escribir
  - Etapa 4 (oferta y avance), probada por Nini el 31-12-2026 con los emuladores ("funciona bien"). Se le pidió probar la oferta y su aceptación; falta confirmar si también probó marcar realizado y contratar directo, que sí pasan las pruebas automáticas. No está publicada en `oficioya-dev`:
    - Oferta en el chat con monto y fecha acordada, ambos obligatorios. Se puede cambiar mientras no la acepten
    - El trabajador la acepta o la rechaza. Si dos aceptan a la vez, solo una persona se queda con el trabajo; a los demás se les avisa y su chat se cierra
    - Cada parte marca el trabajo como realizado; con las dos, queda realizado
    - Contratar directo desde Buscar, visible solo para las dos partes, y cancelarlo mientras no lo acepten
    - Acciones según el rol, que sale de comparar `clientId` y `workerId`
    - Reglas con pruebas: nadie cambia ofertas, acuerdos ni estados desde el navegador
  - Etapa 5 (calificaciones y reclamos), probada por Nini el 31-12-2026 con los emuladores, incluidos cancelar un trabajo aceptado y resolver un reclamo. No está publicada en `oficioya-dev`:
    - Al terminar el trabajo, cada parte califica a la otra de 1 a 5 estrellas, con comentario opcional, una sola vez
    - Perfil de cada persona con su promedio, sus notas y los comentarios. Se abre desde Ofertas, Buscar, el chat y Mi cuenta
    - Cancelar un trabajo ya aceptado, con motivo, mientras nadie lo haya marcado como realizado
    - Abrir un reclamo, que congela el trabajo. Panel de administración para leer el caso y dejarlo realizado o cancelado, con una explicación para ambos, y elegir quién puede calificar
    - `npm.cmd run administrador correo@example.com`: da el permiso de administración en los emuladores
    - Reglas de `reviews`, `disputes` y `admins`, con pruebas: nadie se da permisos, cambia su promedio ni resuelve reclamos desde el navegador
  - Etapa 5b, aprobación de publicaciones (pedido de Nini), probada por Nini el 31-12-2026 con los emuladores, en Windows ("funciona bien"). No está publicada en `oficioya-dev`:
    - Los trabajos y oficios nuevos o editados quedan "En revisión" y no los ve nadie más
    - Panel "Administración: publicaciones": aprobar, rechazar con motivo y dar de baja con motivo. Quien publicó lee el motivo en su lista
    - Si la publicación cambia mientras se revisa, no se aprueba: hay que leer la versión nueva
    - Reglas de `jobs`, `services` y fotos con pruebas: nadie aprueba lo suyo desde el navegador ni cambia una foto ya publicada
  - Etapa 6 (identidad), probada por Nini el 02-01-2027 con los emuladores: enviar, rechazar, aprobar, publicar y postular. No está publicada en `oficioya-dev`:
    - Mi cuenta > Verificación de identidad: RUT con dígito verificador, carnet por ambos lados, selfie y autorización
    - Panel "Administración: identidades": ver los documentos, aprobar, rechazar con motivo y quitar una verificación
    - Sin verificación no se publica, postula, oferta, contrata ni acepta. Lo exigen las reglas y el servidor, no solo la pantalla
    - "Identidad verificada" en Mi cuenta y en el perfil que ven los demás
    - Reglas de `identity` y de los documentos, con pruebas: nadie se verifica solo, y ni su dueño puede volver a abrir las fotos
  - Demo con datos inventados (pedido de Nini, 02-01-2027), para mostrarla a una municipalidad. Probada con los emuladores; no está publicada:
    - `npm.cmd run demo`: crea personas, oficios, trabajos, chats, ofertas, calificaciones y un reclamo, usando la misma app, sus reglas y su servidor
    - En internet, la app avisa que es una demostración y el formulario de identidad envía dibujos en vez de fotos
    - El servidor acepta solo RUT inventados, desde 40.000.000, en todos los entornos
    - App Check, límites de Storage y pasos para publicar, en README.md
- **Decisiones tomadas:**
  - Blaze se activa, solo en el proyecto de la demo (Nini, 02-01-2027). La demo va en un proyecto propio, `oficioya-demo`, porque `oficioya-dev` se creó con un correo de la universidad
  - Partir de cero, con los datos en Santiago (`southamerica-west1`)
  - Dejar los cobros para el final (Nini, 31-12-2026): Storage y Cloud Functions se desarrollan y prueban con emuladores, sin activar Blaze. Sin Blaze, las fotos y el servidor no pueden funcionar en internet: habrá que decidirlo antes del piloto
  - La billetera no aparece hasta la etapa 7, y los textos no hablan de cobrar ni liberar pagos, porque la primera versión no maneja dinero
  - Se necesitan Node 24.12 o superior y, para los emuladores, Java 25 o superior
  - El perfil se completa en un segundo paso, igual para correo y Google. Si se corta a la mitad, la app lo pide de nuevo al entrar
  - El teléfono es opcional y privado: se guarda en `private/{uid}` y solo lo lee su dueño
  - La contraseña pide 8 caracteres como mínimo en la app
  - Se usan las 8 comunas del prototipo hasta decidir dónde parte el piloto
  - Montos entre $5.000 y $10.000.000, en pesos enteros. La tarifa de un oficio se muestra como "Desde"
  - La fecha del trabajo es opcional ("a convenir"). Si ya pasó, el trabajo deja de mostrarse en Ofertas y su dueño ve un aviso para editarlo
  - Los trabajos no se borran, se cancelan. Los oficios sí se borran, con sus fotos
  - Las publicaciones propias aparecen en Ofertas y Buscar trabajadores con el aviso "Es tu publicación" (pedido de Nini). Nadie puede postular a su propio trabajo
  - La tarjeta ya muestra todo el trabajo: no se agrega otra pantalla de detalle por ahora
  - Un invitado ve el nombre de quien publica, pero no su foto de perfil
  - Cada foto se achica en el celular y se convierte a JPEG, lo que también quita la ubicación guardada en el archivo
  - Con la postulación retirada o el trabajo cancelado, el chat se puede leer, pero no escribir
  - Cada modo muestra solo los chats de ese rol. El inicio avisa si hay chats sin leer en el otro modo
  - Los mensajes y las fotos enviadas no se editan ni se borran: pueden servir para resolver un reclamo (etapa 5)
  - Los mensajes tienen 1.000 caracteres como máximo y una foto cada uno
  - La oferta formal de la etapa 4 debe incluir la fecha acordada (pedido de Nini)
  - Por ahora la app no cobra ni dice que retiene dinero: el pago se acuerda por fuera. Cómo ganar dinero se verá después (Nini, 31-12-2026)
  - La oferta siempre lleva fecha acordada (pedido de Nini), futura y dentro de un año
  - La app no cobra ni dice que retiene dinero: el pago se acuerda por fuera (Nini, 31-12-2026). La forma de monetizar se verá después
  - Se puede ofrecer el mismo trabajo a varias personas: se lo queda la primera que acepte
  - A quienes no fueron elegidos no se les dice a quién se asignó
  - Con el trabajo en curso o realizado, el chat sigue abierto para coordinar el pago
  - Dos promedios por persona, uno como trabajador y otro como empleador, porque una misma cuenta puede usar ambos modos
  - Una calificación no se edita ni se borra. Se califica un trabajo realizado. Uno cancelado, solo si hubo un reclamo y la administración lo permitió
  - Al resolver un reclamo, la administración elige quién califica: ambos, solo el empleador, solo el trabajador o ninguno (pedido de Nini, 31-12-2026). Por ejemplo, solo el empleador si el trabajador no llegó
  - Las calificaciones son públicas; el perfil pide iniciar sesión
  - Un trabajo en curso lo puede cancelar cualquiera de las dos partes. Si alguien ya lo marcó como realizado, solo queda el reclamo
  - Si una parte cancela y la otra no está de acuerdo, esta puede abrir un reclamo
  - Hay un solo reclamo por trabajo y su resolución es definitiva. Con el trabajo realizado por ambos, ya no se puede reclamar
  - La app avisa que no puede devolver dinero, porque no maneja el pago
  - Administra quien esté en la colección `admins`. En los emuladores se agrega con un comando; en un proyecto real, desde la consola de Firebase. No hay botón en la app para darse ese permiso
  - La administración lee el chat y las fotos de las dos partes solo mientras el reclamo está abierto, y no puede resolver uno en que participa
  - Toda publicación se aprueba antes de mostrarse, y editarla la devuelve a revisión, aunque el cambio sea pequeño
  - Habrá dos cuentas administradoras (Nini, 31-12-2026). El permiso se da por UID en `admins`, nunca por correo: hoy alguien puede registrarse con un correo ajeno. Los correos no se escriben aquí porque el repositorio es público
  - Una cuenta administradora puede aprobar sus propias publicaciones, pero no resolver un reclamo en que participa
  - La identidad se exige antes de publicar, postular o contratar, no al registrarse: cualquiera puede registrarse y mirar (Nini, 31-12-2026)
  - Las fotos del carnet y la selfie se borran al aprobar o rechazar (Nini, 31-12-2026)
  - Las cuentas creadas antes también tienen que verificarse. Lo que ya tenían en curso sigue
  - No se aprueba una publicación de alguien sin verificar
  - Con la identidad verificada, el nombre no se cambia: si no, alguien podría verificarse y luego hacerse pasar por otra persona
  - Las fotos pasan por el servidor y no se comparten con una dirección, que podría abrir cualquiera que la tuviera
- **Próximo paso:** crear `oficioya-demo`, activar ahí Blaze y publicar la demo; después, etapa 7 (pagos) o preparar la etapa 8, según lo que decida
- **Pendiente:**
  - Aviso de trabajos nuevos (sección 3): falta decidir en qué etapa va
  - Decidir si una calificación debe quedar oculta hasta que la otra persona también califique, para evitar represalias
  - Decidir cómo quitar un comentario ofensivo o con datos personales antes de abrir al público
  - La administración no recibe avisos de reclamos ni de publicaciones nuevas: hay que revisar el panel. Si nadie lo revisa, nada se publica
  - El nombre y la foto de perfil no pasan por revisión, y se ven en lo publicado
  - Decidir si más adelante solo se revisan las cuentas nuevas
  - Decidir si el empleador podrá retirar una oferta sin reemplazarla ni cancelar el trabajo
  - Decidir si hará falta bloquear o denunciar a una persona en el chat antes de abrir al público
  - Quitar el aviso "Versión de prueba" y el rechazo de RUT reales (`esRutInventado`, en la app y el servidor) solo después de la revisión legal
  - Al pasar a producción: quitar `X-Robots-Tag: noindex` de `firebase.json`, que esconde la demo de los buscadores
  - Los demás ven el nombre y la foto de perfil, pero la administración solo compara el nombre: la foto de perfil puede ser de otra persona
  - Decidir cómo corrige su nombre alguien ya verificado. Hoy hay que quitarle la verificación y que la envíe de nuevo
  - Decidir la edad mínima. La fecha de nacimiento está en el carnet, pero la app no la pide
  - Al activar Storage real: aplicar `configuracion/` (README.md, "Publicar la demo", paso 7). Permite ver los documentos, limpia los envíos a medias y desactiva la papelera de 7 días de Google, que si no conservaría los carnets borrados
  - App Check: programado; falta crear la clave y exigirlo al publicar
  - Decidir si se exigirá confirmar el correo. Hoy alguien puede registrarse con un correo que no es suyo
- **Errores conocidos:** ninguno en la base nueva. Los de la sección 4 son del prototipo y se resuelven en su etapa
