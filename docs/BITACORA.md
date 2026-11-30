# Bitácora del flujo de agentes

Registro de cada vuelta del flujo (entendimiento, construcción, limpieza, ciberseguridad, QA y CI/CD hasta `dev`). Producción queda fuera: solo se toca con autorización explícita del responsable, que no se ha dado.

Los reportes completos de seguridad y QA están publicados como comentarios en cada PR.

## Estado al 24/11/2026, 02:19

| Unidad | PR | Rama | Estado |
|---|---|---|---|
| Acceso al panel (P-08) | #3 | feat/panel-acceso | Fusionado en `dev` |
| Catálogo y colecciones (P-02, P-03) | #5 | feat/catalogo-p02-p03 | Fusionado en `dev` |
| Inicio del panel (P-09) | #6 | feat/panel-dashboard | Fusionado en `dev` |
| Gato asomándose | #11 | feat/asset-gato-asomandose | Fusionado en `dev` |
| Huella de cierre y favicon | #12 | feat/cierre-huella-favicon | Fusionado en `dev` |
| Carrito y pedido | #4 | feat/carrito-pedido | Fusionado en `dev` |
| Barra superior y acceso del panel | #13 | fix/panel-barra-superior | Fusionado en `dev` (`e29ada8`) |
| Capa de datos en MongoDB Atlas | #15 | feat/base-de-datos | Fusionado en `dev` (`3de353c`) |
| Tienda (catálogo, colecciones, ficha, barra, pie, 404) | #14 | fix/tienda-fidelidad | Fusionado en `dev` (`82197b6`) |
| Portada y Acerca de | #2 | feat/landing-p01 | Fusionado en `dev` (`ed120ee`) |
| Inventario | #7 | feat/panel-inventario | Fusionado en `dev` (`db303f8`) |
| Mi página | #9 | feat/panel-mi-pagina | Fusionado en `dev` (`ac652e3`) |
| Chat IA y Redes | #8 | feat/panel-chat-redes | Fusionado en `dev` (`a1bbda8`) |
| Finanzas | #10 | feat/panel-finanzas | Fusionado en `dev` (`8cb502b`) |
| Bitácora | #16 | docs/bitacora-flujo | Fusionado en `dev` (`d7e52ca`) |
| Avance de la base de datos | #18 | docs/avance-base-de-datos | Fusionado en `dev` (`d2f03d1`) |
| Búsqueda visible en el catálogo | #17 | fix/tienda-fidelidad | Fusionado en `dev` (`0eb7c37`) |
| CI sin atribución a asistentes | #20 | ci/sin-atribucion | Fusionado en `dev` (`902643d`) |
| Resultado del CI/CD en `dev` | #21 | docs/bitacora-cicd-dev | Fusionado en `dev` (`ffa5ea0`) |
| Bitácora de la vuelta 5 | #23 | docs/bitacora-23-11 | Fusionado en `dev` (`d9d3d76`) |
| Mi página: selector de destacados | #19 | feat/panel-mi-pagina | Fusionado en `dev` (`12f73ca`) |
| Cruz `fokin_x` en la huella de cierre | #22 | feat/fokin-x | Fusionado en `dev` (`2a6a581`) |
| Fidelidad del panel | #24 | fix/fidelidad-panel | Fusionado en `dev` (`62419bf`) |
| Fidelidad de las páginas públicas | #25 | fix/fidelidad-publica | Fusionado en `dev` (`ba2ed68`) |
| Aviso de cookies | #26 | feat/cookies-y-faltantes | Fusionado en `dev` (`baa4c42`) |
| Desplegables del panel con clic o toque | #27 | fix/desplegable-panel | Fusionado en `dev` (`dab3dd5`) |
| Panel a pantalla completa | #30 | feat/panel-pantalla-completa | Borrador a `dev` |
| Base del Core API | #47 | refactor/backend-base | Fusionado en `dev` (`d982981`) |

## Vuelta 1 (22/11/2026)

Construyó las nueve unidades del PRD v1.4. Pasaron todas las fases y se fusionaron #3, #5 y #6. Las demás quedaron bloqueadas por hallazgos de QA sin cerrar.

## Vuelta 2 (23/11/2026, madrugada)

Se cortó a medias por límite de uso. El responsable entregó `gato_asomandose.png` (#11) y fijó el método de fidelidad de `docs/DISENO.md`.

## Regla obligatoria de UI literal (23/11/2026, 03:30)

El responsable pidió seguir los wireframes al pie de la letra: solo las pantallas, ventanas emergentes y desplegables dibujados, con las medidas, rotaciones y recortes del SVG (tolerancia ±1 px). Quedó como cambio 7 en `docs/CAMBIOS_PRD_TRD.md`. Lo que salió de la interfaz: aviso de cookies y GA4, panel de filtros, índice `/colecciones`, `/dev/ui-kit`, menús móviles, avisos flotantes y esqueletos de carga.

Excepción del mismo día (07:55): la página 404 se mantiene para toda ruta desconocida.

## Vuelta 3 (23/11/2026, 07:00 a 14:20)

Se fusionaron #12, #4 y #13. La corrida se pausó a pedido del responsable y se reanudó sobre el trabajo sin commitear de cada rama.

Hallazgos que siguen abiertos tras dos rondas de corrección:

| PR | Severidad | Defecto |
|---|---|---|
| #7 | high | `ProductForm` permite guardar una prenda publicada sin fotos; el catálogo falla al renderizarla (`imageUrl(undefined)`). |
| #14 | medium | El enlace del carrito en la barra mide 41×38 px por debajo de 1024 px; el mínimo táctil es 44 px. |
| #8 | low | La respuesta del Chat IA que llega después de salir de la pantalla no se guarda en el historial. |

Portada (#2), Mi página (#9) y Finanzas (#10) terminaron la construcción en verde, pero el flujo no las pasó a limpieza: sus constructores dejaron notas en el campo de bloqueo y el flujo las tomó como bloqueos reales.

Pendientes de integración:

- `components/ui/Modal.jsx`: la rama de la tienda reduce opciones que usa Mi página (`hideClose`, `classNames`). Hay que integrarlas antes de fusionar la segunda.
- Al terminar todo: borrar `Toast.jsx`, `Skeleton.jsx` y `ToastProvider`, y la rama `develop`.
- Staging en Vercel: no existe proyecto; espera la sesión del responsable.

Higiene de git: se reescribieron los mensajes de commit de #7, #8 y #10 que citaban archivos de configuración del asistente. Los árboles no cambiaron.

## Vuelta 4 (23/11/2026, 14:00 a 14:55)

Cerró los tres hallazgos abiertos: #7 exige al menos una foto para publicar (`5df4064`), #14 da 44 px de área táctil al carrito de la barra (`c993bca`) y #8 guarda en el historial la respuesta del Chat IA que llega con la pantalla cerrada (`42b8e02`). #2, #7, #8, #9, #10 y #14 pasaron limpieza y correcciones de QA con la integración en verde.

## Integración en `dev` (23/11/2026, 15:00)

A pedido del responsable se fusionaron en `dev` los ocho PR abiertos, en este orden: #15, #14, #2, #7, #9, #8, #10 y #16. Cada fusión se probó en local con Node 26 (lint, pruebas y build) antes de seguir con la siguiente. Al final: 49 archivos y 392 pruebas del frontend, y 21 pruebas de la base de datos, en verde.

Conflictos resueltos:

| PR | Archivo | Resolución |
|---|---|---|
| #2 | README, ARQUITECTURA, NOTICE de íconos, `analytics.js`, `apiClient.js` | Las dos ramas implementaban el cambio 7 (eventos sin cookies); queda el texto de #2. |
| #2 | `ProductModal.test.jsx`, `catalog/testing.jsx` | Se conserva la ficha del wireframe de #14. `renderCatalogRoute` monta la portada como ruta índice, porque #14 agregó «Inicio» como índice para las redirecciones. |
| #7, #9 | `components/ui/Modal.jsx` | Queda la API de #14 (`hideClose` y `classNames`). De #7 entran el bloqueo de scroll con modales anidados y la huella movible con `--paw-top` y `--paw-right`; sus tres diálogos pasan a `classNames.frame`. |
| #9 | `lib/imageUpload.js` | Une los límites y la foto obligatoria de #7 con `imageUploadProblem` de #9. |
| #8, #10 | `styles/theme.css` | Se conservan los tokens de cada rama; tienen nombres distintos. |
| #10 | `docs/CAMBIOS_PRD_TRD.md` | El contrato de Finanzas pasa a ser el cambio 14, porque del 8 al 13 ya eran de la base de datos. |

Corrección posterior (23/11/2026, 15:30): en la fusión de #2, README, ARQUITECTURA y el NOTICE de íconos se resolvieron tomando el archivo entero de la portada, y se perdieron líneas de #15 y #14 que no estaban en conflicto (stack, scripts `db:*` y carpeta `database/` del README; estructura de la tienda y capa de datos en ARQUITECTURA). Se recuperaron en el PR del avance de la base de datos. Las demás fusiones se revisaron archivo por archivo contra la fusión automática y no perdieron nada.

Higiene de git: diez commits de la capa de datos (los ocho de #15 y dos posteriores) citan a un asistente como coautor. La reescritura de sus mensajes ya está preparada sin cambiar ningún árbol, pero espera a que se detenga el flujo de agentes, porque `fix/tienda-fidelidad` ya integró ese historial y forzar `dev` antes desalinearía la rama.

Los pendientes de integración de la vuelta 3 quedaron cerrados: `Modal` lleva las opciones que usa Mi página, y `Toast.jsx`, `Skeleton.jsx` y `ToastProvider` ya no existen en `dev`.

## CI/CD de la integración (23/11/2026, 15:40)

Sobre `dev` en `d2f03d1`, con #14, #2, #7, #8 y #10 ya fusionados:

- CI de `dev`: verde ([run 45249401381](https://github.com/Utmostbrian/VintagitoZZZ/actions/runs/45249401381)). En local con Node 26.8.2, los mismos pasos del CI en verde: lint, 392 pruebas del frontend y 21 de la base de datos, build y `npm audit --audit-level=high` sin vulnerabilidades.
- Smoke y E2E contra `vite preview` del build de `dev` con el mock: 18 de 18 flujos en verde a 1440 y 360 px (portada con las cuatro colecciones, Acerca de, catálogo con ficha y cierre por la huella, 404, Inventario, Finanzas, Chat IA, Redes sociales y Mi página), y 5 de 5 en la regresión del carrito, la barra del panel y la recuperación de clave. Sin scroll horizontal, errores de consola, avisos flotantes ni esqueletos.
- No se desplegó a staging: no existe el proyecto de Vercel. Las pruebas no escribieron en Atlas, así que no quedaron datos que limpiar.
- El paquete de preparación para producción (bloqueos, configuración, migraciones con ensayo y reversión) está en el espacio de QA. Producción sigue sin tocarse.

## Vuelta 5 (23/11/2026, 15:45 a 18:30)

- #17 y #21 pasaron QA y se fusionaron. #20 agrega al CI el job `atribucion`, que en cada PR rechaza commits con coautoría de un asistente de IA. Como el repositorio no tiene protección de ramas, el job avisa pero no bloquea la fusión.
- #19, Mi página. QA sobre `bdb9df1`: security y contracts sin hallazgos, tres candidatos descartados por verificación y uno confirmado de severidad baja (F4). F4: el test de la vista previa no cubría cambiar de archivo ni revocar la URL. Se cerró en `a1a63cb` con un test que falla si el efecto pierde sus dependencias. Falta repetir la suite completa del frontend: en la primera corrida cuatro pruebas no tocadas por el PR fallaron por timeout con la máquina saturada (carga 289) y pasaron al correrlas aisladas.
- #22, la cruz `fokin_x.svg` entregada por el equipo de UI, va en las cinco ventanas emergentes que la dibujan. Ocupa la caja del wireframe (52,88 × 52,88, sin rotación) y su superposición con los trazos da IoU 0,996.

### Pedidos del responsable en esta vuelta

| Pedido | Resolución |
|---|---|
| No agregar botones de pausa en los carruseles | Se borran `PlaybackToggle` y sus usos. Un test impide que vuelva un botón «Pausar» o «Reanudar». El carrusel se detiene solo con el puntero encima o con foco, y no se mueve con `prefers-reduced-motion`. |
| Respetar assets y tamaños del wireframe | Auditoría con medición automática del SVG contra `getBoundingClientRect` en las pantallas públicas y del panel. Las desviaciones confirmadas se corrigen en `fix/fidelidad-publica` y `fix/fidelidad-panel`. |
| Menos zoom | Escala global 0,85 desde 1024 px, definida en una sola variable (`--design-scale`). Debajo de 1024 px se mantiene en 1 para no bajar los objetivos táctiles de 44 px. Reemplazada el mismo día por 0,67 (cambio 18, #25; ver vuelta 6). |
| «Algunos de Nuestros Favoritos» más rápido y con transición de cartas | El cambio de prenda pasa de 4 s a 2,5 s. La transición de unos 600 ms anima `transform` y `opacity` en la carta y `clip-path` en el recorte de la foto. En reposo las medidas siguen siendo las del wireframe. |
| Aviso de cookies del wireframe `cookies.svg` | Vuelve el aviso, que el cambio 7 había quitado. GA4 se carga solo después de «Aceptar» y solo si existe `VITE_GA4_MEASUREMENT_ID`. |

### Decisiones pendientes del responsable

| Tema | Detalle | Estado |
|---|---|---|
| Posición del aviso de cookies | El wireframe dibuja la tarjeta sin la página. Propuesta: fija abajo y centrada, sin fondo oscurecido. | Resuelta en #26 (cambio 30): fija al pie, centrada, sin fondo oscurecido. |
| Botones del aviso | Rectángulo de 227×51, que con el trazo de 2 px se ve de 229×53. Propuesta: caja de 227×51 con el trazo por fuera. | Resuelta en #26 (cambio 30): se toma la caja visible del SVG con el trazo, 229×53 y 228×53. |
| Botón «Guardar» y campo «Contraseña actual» del perfil | No están en el wireframe, pero sin ellos no se puede guardar ni cambiar la clave con seguridad. Siguen en la app. | Pendiente (cambio 26) |
| Desplegable «Colección» en el formulario de producto | Los wireframes Añadir/editar producto y Elegir colección de la prenda se contradicen. | Pendiente (cambio 27) |
| Ortografía del wireframe | El wireframe dice «codigo», «Recuerdame» y «Olvidaste tu contraseña?». La app mantiene la ortografía correcta. | Pendiente (cambio 28) |

Higiene de git: la coautoría de un asistente sigue en diez commits de `dev`. La protección contra force push impide reescribir `dev`; en su lugar, el job `atribucion` del CI y un hook `commit-msg` local evitan commits nuevos con esa coautoría.

## Vuelta 6 (23/11/2026, 18:30, a 24/11/2026, 02:19)

Fusiones en `dev`, en este orden:

| PR | Unidad | Commit de fusión |
|---|---|---|
| #19 | Mi página: selector de destacados | `12f73ca` |
| #22 | Cruz `fokin_x` en la huella de cierre | `2a6a581` |
| #24 | Fidelidad del panel | `62419bf` |
| #25 | Fidelidad de las páginas públicas | `ba2ed68` |
| #26 | Aviso de cookies | `baa4c42` |
| #27 | Desplegables del panel con clic o toque | `dab3dd5` |

- #24, fidelidad del panel: cambios 20 a 29 de `docs/CAMBIOS_PRD_TRD.md`. Pasó QA en cinco vueltas (r1 a r5) y una vía corta en `ae8d9cd`, que cerró los dos hallazgos low de r5. Quedan registradas como inconsistencias del propio wireframe, sin corregir: «Cerrar sesión», que los wireframes dibujan a distancias distintas del borde inferior según la pantalla (el panel usa 46,7 px, la de la mayoría), y el modal «Añadir producto» abierto desde Inicio (Δy +38, porque el wireframe lo centra en el lienzo de 1644 px).
- #25, fidelidad de las páginas públicas: cambios 15 a 19. Pasó QA en r1 a r6 y una vía corta en `512e7d0`, que cerró los dos low de r6.
  - Escala `--design-scale` de 0,67 desde lg, equivalente al zoom del 67 % que pidió el responsable. Reemplaza la 0,85 de la vuelta 5. Por debajo de lg vale 1, para no bajar los objetivos táctiles de 44 px.
  - Ancho completo, sin lienzo centrado: cada pieza lleva su centro a su fracción del ancho del SVG.
  - Favoritos avanza solo cada 2500 ms con transición de cartas. Sin botones de pausa, por pedido del responsable.
  - El panel se dibuja en una columna con el ancho y el centro de su SVG, y sus modales se centran con `wf-dialog-cx`.
- #26, aviso de cookies: cambio 30. El responsable pidió activarlo («activa la pantalla de cookies inicial»); la ubicación y los botones de 229×53 se tomaron del SVG, y con eso se cierran las dos decisiones del aviso que la vuelta 5 dejó pendientes. GA4 se carga solo tras «Aceptar» y solo si existe `VITE_GA4_MEASUREMENT_ID`. El aviso no se muestra dentro de la «Vista en vivo» del panel.

### QA por PR

| PR | Corrida | Commit | Veredicto | Comentario |
|---|---|---|---|---|
| #24 | r1 | `234c74d` | Aprobado con observaciones | [7117767980](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7117767980) |
| #24 | r2 | `67594af` | Aprobado con observaciones | [7118222740](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7118222740) |
| #24 | r3 | `b505f23` | Aprobado con observaciones | [7118618315](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7118618315) |
| #24 | r4 | `0c2e06a` | Aprobado con observaciones | [7120096367](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7120096367) |
| #24 | r5 | `b6631d3` | Aprobado con observaciones | [7120640248](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7120640248) |
| #24 | Vía corta | `ae8d9cd` | Aprobado | [7120682078](https://github.com/Utmostbrian/VintagitoZZZ/pull/24#issuecomment-7120682078) |
| #25 | r1 | `37d661a` | Aprobado con observaciones | [7118065228](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7118065228) |
| #25 | r2 | `413517d` | Aprobado con observaciones | [7118476259](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7118476259) |
| #25 | r3b | `2931b5d` | Aprobado con observaciones | [7120505909](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7120505909) |
| #25 | r4 | `c3c34ce` | Aprobado con observaciones | [7121131810](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7121131810) |
| #25 | r5 | `82f4eac` | Aprobado con observaciones | [7121672176](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7121672176) |
| #25 | r6 | `f97d745` | Aprobado con observaciones | [7121986626](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7121986626) |
| #25 | Vía corta | `512e7d0` | Aprobado | [7122055356](https://github.com/Utmostbrian/VintagitoZZZ/pull/25#issuecomment-7122055356) |
| #26 | r1 | `a9af663` | Aprobado con observaciones | [7122382034](https://github.com/Utmostbrian/VintagitoZZZ/pull/26#issuecomment-7122382034) |
| #26 | Vía corta | `daf3869` | Aprobado | [7122441903](https://github.com/Utmostbrian/VintagitoZZZ/pull/26#issuecomment-7122441903) |
| #27 | r1 | `f805406` | Aprobado con observaciones (1 medium, 1 low) | [7123142674](https://github.com/Utmostbrian/VintagitoZZZ/pull/27#issuecomment-7123142674) |
| #27 | r2 | `ad69e2c` | Aprobado con observaciones (2 medium, 1 low; en Safari el botón no cerraba su lista) | [7123409343](https://github.com/Utmostbrian/VintagitoZZZ/pull/27#issuecomment-7123409343) |
| #27 | r3 | `91be7a7` | Aprobado (Chromium y WebKit, 4 anchos y toque) | [7123807666](https://github.com/Utmostbrian/VintagitoZZZ/pull/27#issuecomment-7123807666) |

La revisión de seguridad de la fase 3 quedó sin hallazgos en #24 (`234c74d`) y en #25 (`37d661a`).

### QA E2E final sobre `dev` en `baa4c42`

Playwright headless contra el servidor de Vite con el mock, a 390, 1024, 1440 y 1920 px. Veredicto: **aprobado con observaciones**, solo en Chromium: WebKit no se corrió porque la versión 2359 que pide Playwright no está instalada.

- Flujos: aviso de cookies, 404, portada, catálogo, carrito y panel. Todos pasaron en los cuatro anchos salvo un paso del panel.
- En las 144 páginas auditadas no hubo scroll horizontal, botones de pausa ni `pageerror`.
- F1 (high): los desplegables «Categoría» y «Colección» del formulario de prenda, y el filtro de Inventario, no elegían la opción al hacer clic o tocar su texto; solo funcionaban con teclado. Se corrigió en #27, fusionado como `dab3dd5`: la lista toma el foco al pulsarla, Escape con el foco en la lista cierra solo la lista y el botón retiene el foco al presionarlo también en Safari.
- O1: el login sin sesión registra un 401 de `/api/auth/refresh`. Es la comprobación de sesión esperada y no rompe nada.

## Vuelta 7 (24/11/2026)

- Panel a pantalla completa (#30, fusionado en `dev` como `54b1064`): cambio 31 de
  `docs/CAMBIOS_PRD_TRD.md`. Pedido del responsable: «que abarque toda la pantalla pero tiene que tener
  la misma jerarquia que los wireframes» y «evita centrar los modales, espacios libres»; decisión
  «Columnas fluidas». Construido con TDD; medido en Chromium a 390, 1024, 1280, 1440, 1470 y 1920 px
  (modales a 0,1 px o menos del SVG × 0,67 y sin scroll horizontal). Pasó limpieza, seguridad y QA sin hallazgos pendientes.

### Columnas fluidas en las páginas públicas

Pedido del responsable: «evita centrar los modales, espacios libres. tiene que reaplicar a la perfeccion los
wireframes», y antes «sigue al pie de la letra los wireframes manten los espacios asignados pero adaptalos
para nuestra tamanño».

- #31 (rama `feat/publico-columnas-fluidas`, fusionado en `dev`), cambio 32 de `docs/CAMBIOS_PRD_TRD.md`. Las tarjetas dejan de ser
  cajas fijas ubicadas con `wf-cx`. Cada rejilla toma del SVG sus columnas, márgenes y huecos, y las
  tarjetas crecen con la ventana. La ficha de prenda guarda los márgenes del SVG y no se centra.
- Medido con Playwright a 390, 1024, 1280, 1440, 1470 y 1920 px: márgenes y huecos iguales al SVG (±1 px) y
  sin scroll horizontal. En la ficha de prenda la medición mostró que la foto crecía con su proporción
  (606 × 791 px a 1470) y empujaba el precio y el botón debajo del borde de la pantalla. Ahora la foto, las
  miniaturas y la columna de datos guardan su alto del SVG; hay un test que lo cubre.
- `wf-dialog-cx-*` y la utilidad de márgenes de la ficha se retiraron de `theme.css`: la ficha usa márgenes
  simples y el panel, `WIREFRAME_DIALOG_FRAME`.
- Se corrigió un fallo que apareció al medir: con `prefers-reduced-motion` el carrusel de favoritos rompía
  la portada al montarse, porque la transición global de 0,01 ms ya corría antes de la primera medida. Hay
  un test que lo reproduce.

### KPI del panel idénticos a sus wireframes

- #32 (rama `feat/kpis-wireframe`), cambio 33 de `docs/CAMBIOS_PRD_TRD.md`. Pedido del responsable: «igualmente
  los kpis, tienen que mantener el estilo dado por los wireframes» y «tiene que ser un clon identico a los
  wireframes. pero con las reglas establecidas». Íconos de `Assets/ICONOS` con el trazo del wireframe, sin
  trazados en el JSX, y tipografía y divisores del SVG en Inicio, Inventario y Finanzas. Construido con TDD;
  medido en Chromium a 1440 px (a 0,5 px o menos del SVG × 0,67) y sin scroll horizontal de 390 a 1920 px.
  Pasó limpieza, seguridad y QA sin hallazgos.

### Gato del banner de Colección

- Pedido del responsable: «las colleciones no muestran correctamente el gato, tiene que seguir los wireframes».
  Con las columnas fluidas el banner se estira pero su alto sigue fijo, y el gato se medía en porcentaje del
  ancho: a 1102 px medía 1,99 veces el alto del banner y a 1920, 3,64 (en el SVG, 1,71). Desde lg el gato
  guarda la caja del SVG (548 × 442) y lleva su centro a la misma fracción con `wf-cx`. Medido con
  Playwright a 1024, 1102, 1440 y 1920 px: 1,711 veces el alto, borde superior al 2,5 % y centro al 72,1 %,
  sin scroll horizontal.

### «Categorías» con la caja de despliegue de los wireframes

- Pedido del responsable: «en categoria utiliza la caja de despligue dada por los wireframes, no el natural
  del sistema, fixea eso siguendo todas las reglas establecidas». Cambio 34 de `docs/CAMBIOS_PRD_TRD.md`.
- El `<select>` nativo se reemplaza por un combobox de solo selección con la caja de «Colecciones» del
  wireframe Colección Old Money, porque ningún wireframe dibuja la lista de Categorías abierta. Las
  páginas Colección no tienen ningún filtro desplegable y no cambian.
- Construido con TDD. Medido con Playwright a 390, 1024, 1102×587, 1440 y 1920 px: caja cerrada a 0,01 px
  del SVG × 0,67, filas de 41,53 px (41,54 esperado), lista a 0,33 px del borde de la caja y sin scroll
  horizontal.
### Barra de desplazamiento de la vista en vivo

- Pedido del responsable: «en vista en vivo del superadmin,tienes que usar la barra de deslizamiento que nos
  da los wirefames». Rama `fix/scroll-vista-en-vivo`, cambio 36 de `docs/CAMBIOS_PRD_TRD.md`. La tienda
  dentro del iframe oculta su barra nativa y el panel dibuja al lado la del wireframe 01 · Inicio, que
  mueve el documento de la tienda con la rueda, el pulgar, un clic en el carril, las flechas y el teclado.
  Abierta directamente, la tienda conserva la barra del navegador.
- Medido con Playwright en Chromium a 390, 1024, 1102×587, 1440 y 1920 px: franja de 12,05 px (SVG × 0,67:
  12,06), flecha superior a 2,67 px del borde (2,68), flechas de 5,8 × 5,02 (5,80 × 5,025), pulgar de
  6,69 px de ancho (6,7) que arranca a 10,72 px (10,72); a 390 px, sin escala, las medidas del SVG. Barra
  nativa del iframe de 0 px y sin scroll horizontal en ningún ancho. WebKit quedó sin medir: la versión de
  Playwright del repo pide un WebKit que no está instalado.
### Animaciones suaves

- Pedido del responsable: «agrega soft animations, para evitar esos cortes.» Rama `feat/animaciones-suaves`,
  cambio 35 de `docs/CAMBIOS_PRD_TRD.md`; detalle en la sección «Movimiento» de `docs/DISENO.md`.
- Una duración (200 ms) y una curva para todo; ventanas, desplegables y el aviso de navegación entran y
  salen con un fundido (`usePresence`); páginas, secciones del panel y fotos diferidas entran con un fundido
  de opacidad. Solo opacidad y desplazamiento; con `prefers-reduced-motion` no hay movimiento.
- Las ventanas del panel que el padre monta con `{item && <Ventana />}` seguían cortándose al cerrar:
  desaparecían en el mismo cuadro. `<Presence>` las deja montadas con su último contenido hasta terminar
  el fundido, sin duplicar `usePresence`.
- Medido con Playwright en Chromium a 1470 × 783 y 390 × 844 contra `dev`: posición final de modales y menú
  de perfil sin cambios (0 px) y CLS 0. El estado en reposo no cambia; no se agregaron elementos, textos
  ni botones.

### Píldora activa del catálogo

- Pedido del responsable: «en boton de old money, al colocarlo en uso, la palabra se cambia mueve y se pierde».
  Rama `fix/chip-estilo-activo`.
- Causa: la píldora activa va en negrita, como en el wireframe, pero el relleno lateral de 20 px dejaba 125 px
  para el texto en los 165 px de la píldora; «Old Money» en negrita no cabe y se partía en dos líneas que
  salían del borde.
- Desde lg el texto va centrado sin relleno lateral, como en el SVG, y no se parte (`whitespace-nowrap`). El
  tamaño de la píldora (165 × 40) no cambia.
- Medido con Playwright en Chromium y WebKit a 390, 1024, 1440 y 1920 px, activando cada estilo: antes,
  «Old Money» salía en dos líneas desde 1024 px; después, los 20 casos quedan en una línea dentro de la
  píldora.

### Foto del banner de cada colección

- Pedido del responsable: «fijate bien que las imagenes del hero de colecciones sean las que estan en los
  wireframes, por ejemplo en old money no es el correcto para nada». Rama `fix/hero-colecciones`, cambio 38
  de `docs/CAMBIOS_PRD_TRD.md`.
- Las cuatro estaban mal: el banner usaba la foto de prenda de la tarjeta de la portada
  (`nike_sudadera_morada1`, `adidas_nfl_solera1`, `liquid_blue_90s1` y `polo_ralph_lauren_big_logo_azul1`)
  y los wireframes dibujan otras fotos: cuatro sudaderas en Streetwear, tres sudaderas Nike en Deportivos,
  camisetas Oakley en Vintage y camisas a cuadros en Old Money.
- La foto sale ahora de la `portada` de la colección (`seed/catalog.json` y la migración
  `20261124120000-portadas-de-colecciones`), con el recorte del pattern de cada SVG importado por
  `scripts/assets/collection-banners.py`. El gato no cambia.
- Comparado con el banner del SVG dibujado con `rsvg-convert` (foto, desenfoque de 5 px y caja): RMSE de
  0,4 % a 1 % en las cuatro, contra 36 % entre dos colecciones distintas. Capturas con Playwright a 390,
  1024 y 1440 px.
- El QA midió que, bajo lg, «Colección Old Money» blanco sobre las camisas claras quedaba en 2,85:1 (mediana).
  Bajo lg el título pasa al pie del banner, sobre la parte oscura del degradado: 14,8:1 de mediana y 11,9:1
  en el percentil 10 a 390 px. Desde lg no cambia nada (captura idéntica píxel a píxel a 1440).

### Desplazamiento animado desde el pie

- Pedidos del responsable: «cada que se toque un boton de navegacion en el footer se tiene que generar una
  animacion de scrolleo automatico que lleve al usuario a ese sitio», «y que lo lleve al inicio, que no lo
  mantenga abajo del footer» e «igualmente al ir a acerca de nosotros, se tiene que volver al inicio».
  Rama `feat/footer-scroll-suave`, cambio 37 de `docs/CAMBIOS_PRD_TRD.md`.
- Causa: nada movía el desplazamiento al cambiar de página, así que desde el pie la página nueva quedaba
  abajo (en `dev`, «Inicio» desde el catálogo en `scrollY` 2607 y «Acerca de» en 2189, su final).
- Los enlaces del pie piden un desplazamiento suave con un estado de navegación que lee
  `useScrollToHash`: las páginas suben a 0 y las secciones llegan a su borde. Atrás, Adelante y el resto
  del menú no cambian; con `prefers-reduced-motion` el salto es instantáneo.
- Al medir apareció otro fallo: «Colecciones» se detenía antes de la sección porque las fotos y listas de
  encima cargan después y la empujan (411 px sin animación, 688 px con ella). Ahora la sección se sigue
  hasta que la persona desplaza por su cuenta; hay un test que lo cubre.
- Pedido del responsable: «al estar en home, igualmente tiene que desplegarse el selector de colecciones,
  no solo dentro de una coleccion, pero igual al hacerle click me tiene que llevar a su seccion establecida
  en el home». El triángulo y la lista de colecciones del menú también están en el inicio, sin subrayado,
  y «Colecciones» llega a su sección con el mismo desplazamiento animado.
- QA (#40): se corrigieron dos fallos que encontraron las revisiones. Seguir la sección en la misma página
  podía encadenar el scroll infinito del catálogo al ir a «Contacto»; ahora solo se sigue al llegar desde
  otra página. Además, con teclado el foco quedaba en el pie y el siguiente Tab bajaba de nuevo; ahora pasa
  al destino.
- Construido con TDD. Medido con Playwright en Chromium y WebKit: cada enlace del pie pasa por valores
  intermedios de `scrollY` y termina en 0 o en su sección (0 px). Con `reducedMotion` va en un salto, y con
  1,5 s de retraso en la descarga «Acerca de» también termina en 0. El desplegable del inicio queda a 0 px
  del de Old Money a 390 y 1440 px, sin desplazamiento horizontal.

### Donas del superadmin con un solo diseño

- Pedido del responsable: «en super admin todos los kpis tiene que manejar el mismo estilo redondo de los
  parametros medidos, que todos compartan la misma funcion de diseño» y «que la dona use la misma logica de
  diseno»; referencia: el centro de la dona de Finanzas. Rama `fix/donas-un-diseno`.
- Había tres donas distintas: `InventoryDonut` (Inicio), un `Donut` interno de `InventorySummary`
  (Inventario) y `ExpenseDonut` (Finanzas). Ahora las tres usan `features/admin/Donut.jsx`, con la lógica de
  Finanzas, y cada pantalla le pasa las medidas de su SVG; se borraron las dos implementaciones propias,
  `formatShare` y `percentOf`.
- Diferencias de lógica entre pantallas, unificadas hacia Finanzas:
  - Remate de los arcos: Inicio e Inventario los cortaban rectos; los tres wireframes los dibujan
    redondos, y ahora los tres son redondos con el primer tramo encima.
  - Anillo de cada tramo: Inicio e Inventario dibujaban el gris con el radio y el trazo del negro; los
    wireframes lo dibujan más delgado (18,44 frente a 25,2 en Inicio, 28,29 frente a 37,94 en Inventario),
    como Finanzas. Cada tramo toma el anillo de su posición.
  - Centro: Inicio lo ocultaba al lector de pantalla e Inventario usaba dos párrafos; ahora los tres usan el
    párrafo de Finanzas con la etiqueta y la cifra, legible por el lector de pantalla.
  - Leyenda: el cuadro de color pasa a ser su propia celda, como en Finanzas. Inicio conserva «36 · 72%»
    en una cifra e Inventario la cifra y el porcentaje en columnas, porque así los dibuja cada wireframe.
  - Porcentaje: Inicio usaba `Intl` y los otros dos `Math.round`; queda el redondeo a entero de Finanzas.
  - Tramo en cero: no dibuja arco ni píldora y sigue en la leyenda. Inventario dibujaba la píldora «0%» y,
    con remate redondo, un tramo en cero dejaría un punto.
  - Orden de los tramos: el de los datos (Disponibles y Agotados; en Finanzas, de mayor a menor según el API).
    Con los datos del wireframe los tres coinciden.
- Medidas: radio y trazo medios de cada arco en el render del SVG, medidos desde el centro del anillo negro.
  Los arcos del wireframe no tienen grosor constante: el negro de Finanzas va de 31,25 a 36,75. El gris de
  Finanzas tiene su propio centro, 4 px más arriba. Cambian el anillo negro de Inicio (76,5/24 a 75/25: el
  borde interior quedaba a +1,35 px del SVG × 0,67) y el gris de Finanzas (109,4/26 a 111/25,5: el borde
  interior quedaba a −1,29 px). Detalle en `docs/DISENO.md`.
- Medido con Playwright en Chromium y WebKit a 1440 y 390 px contra `dev` y contra el SVG × 0,67: bordes
  de cada anillo, píldoras, filas de la leyenda y, en Inicio e Inventario, textos del centro a ±1 px.
  Caja, centro y píldoras sin cambios (0 px). Sin scroll horizontal a 390. La columna de cifras de la leyenda de Inventario se corre −3,9 px a
  1440 al separar el cuadro de color, y queda 1,7 px de la fracción del SVG (antes, 5,6).
- Queda como estaba la diferencia propia del centro de Finanzas, que es la referencia: entre «Total» y la
  cifra hay 1,7 px más que en el SVG × 0,67.
- La dona de Inventario ya no mostraba «Reservadas» (cambio 21); se quita ese pendiente de la lista.
### Pantalla 404 del wireframe

- Pedido del responsable: «la pantalla de 404 no se parece en nada acomo esta en los wirefrmaes,
  solucionalo» y «usalo al pie de las letra, como llevamos haciendo». Rama `fix/pantalla-404`, cambio 41
  de `docs/CAMBIOS_PRD_TRD.md`.
- Wireframe nuevo `Alta Fidelidad/UPS, PARECE QUE LA PAGINA NO FUNCIONA.svg` (1440 × 900): pantalla blanca
  sin barra ni pie, el gato de error a la izquierda y «ERROR 404», «¡Ups! / Parece que la pagina no
  funciona» y «Lamentamos el inconveniente, intentelo de nuevo mas tarde» a la derecha, sin botón.
- La 404 anterior («Página no encontrada», párrafo y «Volver al inicio» con barra y pie) se reemplaza. Sale
  para toda ruta desconocida, incluida una colección que no existe; `PublicLayout` oculta la barra, el pie
  y «Saltar al contenido» mientras está montada.
- Tildes: el SVG escribe «pagina», «intentelo» y «mas». Se aplica el criterio en uso del punto 28
  (la pantalla mantiene la ortografía correcta): «página», «inténtelo» y «más».
- Gato: la imagen incrustada en el SVG es byte a byte `Assets/MASCOTA/img_error.png` (MD5 75e1c7a1…) y
  `/assets/mascot/error.webp` es ese archivo a 1200 px sin metadatos; se usa tal cual, sin importar nada.
- Medido con Playwright en Chromium y WebKit a 1440 × 900, 1920 × 1080 y 1024 × 768: gato y títulos dentro
  de ±1 px; «Lamentamos…» queda 1,5 px más ancho en Chromium (3 en WebKit) por el DM Sans variable. Sin
  desplazamiento horizontal a 360, 390, 1024, 1440 y 1920. Capturas lado a lado con el wireframe en el
  workspace de QA.

### Dimensiones del panel y de las pantallas de acceso

- Pedidos del responsable: «igualmente las dimensiones del admin se ven muy alejadas, soluciona todo el
  manejo de dimensiones en el ui» y «igualmente la seccion de login del superadmin no tiene las dimesiones
  correctas, revisa los wireframes y reaplicalo correctamente en el codigo usando las reglas que ya te di
  previamente». Rama `fix/dimensiones-panel`, cambio 40 de `docs/CAMBIOS_PRD_TRD.md`; regla en
  `docs/DISENO.md`.
- Causa medida: con 0,67 y columnas fluidas el panel reparte 1970 px donde su SVG dibuja 1216 (ventana de
  1470); las columnas crecen y lo que va dentro con tamaño fijo no, así que los huecos crecen (título del
  resumen a 854 px del selector de período; SVG × 0,67: 349). Las pantallas de acceso ya medían SVG × 0,67
  a ±1 px y aun así se ven chicas en la ventana.
- Regla: desde lg el panel y las pantallas de acceso se dibujan sobre un lienzo de 1440 px escalado al ancho
  de la ventana (escala = ancho / 1440, tope en 2560 px). Una regla en `theme.css` activada por
  `data-admin-panel`; ninguna pantalla se tocó por separado. La tienda pública sigue en 0,67.
- Medido con Playwright en Chromium y WebKit, antes y después, a 1280, 1440, 1470, 1920 y 2560 px (panel, 41
  medidas por ancho) y a 390, 1280, 1440, 1470 y 1920 px (acceso, 19 medidas): a 1440 px las 60 quedan a
  ±1 px de SVG × ancho / 1440 en los dos motores. En los otros anchos se pasan solo las que dependen del
  texto o de 1 px que ya sobraba a 1440: el alto de la tarjeta de redes (1,2 px a 1280, 1,8 a 2560), el
  campo del chat a 2560 (1,6) y, en el acceso a 1920, el panel blanco, la tarjeta, el botón y la fila de
  huellas (1,2 a 1,3). Sin scroll horizontal en ningún ancho; a 390 px nada cambia. Los modales de 780 px
  entran completos en 1470 × 783 y desplazan 61 px por dentro. Medido sobre las donas nuevas (#42). Capturas
  y tablas en `~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/dimensiones-panel/`.
- «Cambiar contraseña» medía 199 px por su texto; ahora toma los 200 px del SVG (`minWidth` de
  `RecoveryButton`), porque con la escala la diferencia llegaba a 2 px a 1920.

### Trazo de los Favoritos y franja de marcas más rápida

- Pedido del responsable: trazo de 3 px en todas las imágenes de prendas de «Algunos de Nuestros Favoritos» y
  más velocidad en el carrusel de marcas bajo la portada. Las fotos llevan un contorno de tinta de 3 px que
  sigue el recorte de cada tarjeta (central y laterales en perspectiva); la franja pasa de 40 s a 24 s por vuelta.
  Fix rápido sin QA ni Playwright, a pedido del responsable.
- La franja quedaba en blanco a ratos: con dos copias, la franja escalada en pantallas anchas es más ancha que la
  lista y, al inicio de cada vuelta, el relleno izquierdo quedaba vacío. Ahora se repiten las copias necesarias
  para cubrir el ancho medido, cada copia arranca una posición a la izquierda y los logos cargan sin `lazy`.
- El trazo se cortaba al cambiar la prenda central: la transición CSS del recorte empezaba con la forma anterior
  sobre la caja nueva, que la cortaba en sus bordes. Ahora el recorte se anima junto con la FLIP, con la forma
  anterior llevada a la caja nueva (`scalePath`), y nunca sobresale.
- «No tiene que detenerse, solamente cuando el cursor esté encima»: la rotación ya no queda pausada por el foco que
  deja un clic. Sigue pausándose con el foco de teclado, porque la rotación desmontaría el enlace enfocado
  (WCAG 2.2.2).

### Botón «Volver al inicio» en la 404

- Pedido del responsable: «en error 404, lee el nuevo asset que tiene, incluye un boton para volver y
  redimensiona como te mande en la imagen». Rama `fix/404-boton-y-gato`, cambio 41 de
  `docs/CAMBIOS_PRD_TRD.md`. Fix rápido sin QA ni Playwright, a pedido del responsable.
- El wireframe actualizado (24/11/2026, 14:08) suma el botón negro «Volver al inicio» de 234 × 60 en
  `x = 587, y = 578` con radio 20. Es un enlace a la tienda con `Button`, en DM Sans Bold 30, dentro de la
  columna de los textos.
- El gato incrustado (2250 × 2250) es el mismo `Assets/MASCOTA/img_error.png` (MD5 75e1c7a1…), y su
  conversión da el `error.webp` actual píxel a píxel: no cambia ningún archivo de imagen.
- Gato y textos siguen en las mismas coordenadas del SVG; solo se agregó el botón.
- Segundo pedido: «aumenta las dimensiones, como te pase en la captura, solo en esa pantalla». Desde lg la 404
  deja el 67 % y usa la escala del panel (ancho de la ventana / 1440, tope 2560): el lienzo de 1440 × 900 ocupa
  todo el ancho, como en la captura. Las demás pantallas públicas siguen al 67 %.

## Core API: base del backend (24/11/2026)

PR #47 (`refactor/backend-base`), fusionado en `dev` como `d982981`. Deja el Core API como tercer
workspace de npm (`@vintagitozzz/backend`) y reescribe su base sobre la capa de datos.

- Express 5 en ESM. Los modelos salen de `@vintagitozzz/database`: se borran los de `backend/src/models/`,
  `config/database.js` y `backend/src/scripts/` (seed, migración y primer administrador). Seed y migraciones
  viven solo en `database/` (`npm run db:seed`, `db:migrate`, `db:admin:create`).
- Configuración validada con Zod en `backend/src/config/env.js`, único lugar que lee `process.env`; el
  servidor no arranca con una variable ausente o un secreto corto. Plantilla en `backend/.env.example`.
- Autenticación completa: login con bloqueo por IP y correo, refresh token rotativo en cookie HttpOnly con
  ventana de gracia `REFRESH_REUSE_GRACE_MS`, logout, recuperación de contraseña por código (Brevo) y
  `PATCH /api/auth/perfil`. Cambiar la contraseña, por recuperación o por perfil, revoca los refresh tokens.
- Pedidos: crean el pedido con el consentimiento del contrato, copian el costo real y no lo devuelven en la
  respuesta pública.
- ESLint flat con `@stylistic` y Vitest con Supertest en `backend/test/` (8 archivos de prueba); job `backend`
  en `.github/workflows/ci.yml`. Comandos desde la raíz: `npm run lint` y `npm test`.
- Correcciones de autenticación dentro del PR: tope de intentos de recuperación atómico, reuso del refresh
  solo para tokens ya rotados, dos refresh concurrentes con la misma cookie sin cerrar la sesión, tiempo de
  respuesta igual con o sin cuenta al verificar el código, y cierre de las demás sesiones al cambiar la
  contraseña del perfil.

Documentación de esta fusión: README (instalación por workspaces, variables, estado del Core API),
`docs/ARQUITECTURA.md` (sección «Core API»), `docs/BASE_DE_DATOS.md`, `docs/AVANCE_BASE_DE_DATOS.md`,
`docs/CAMBIOS_PRD_TRD.md` (cambios 1, 2 y 14) y `docs/api/openapi-panel-adicional.yaml` (`x-estado-core-api`).

Pendientes del Core API para una segunda tanda, sin fecha: `GET /api/sitio` completo, forma de items y
filtros de `GET /api/productos`, eventos, unos 20 endpoints del panel y las carpetas de Cloudinary por
ambiente (el servidor guarda el `public_id` completo y el modelo espera el relativo). Diferencias abiertas
con la documentación: mínimo de contraseña (12 en el Core API y `database/`, 8 en el panel y el contrato) y
`idempotency_key` en las ventas importadas (el Core API la asigna; el cambio 10 la deja ausente).

## Base de datos (23/11/2026, 13:00 a 15:00)

Responsable del área: Alejandro Salvatierra. Detalle en `docs/BASE_DE_DATOS.md`.

- Cluster `vintagitoZZZ` (M0, MongoDB 8.0, AWS `sa-east-1`) con dos bases: `vintagitozzz_dev` y `vintagitozzz_staging`, cada una con su usuario de `readWrite` exclusivo. Producción no existe y los scripts la rechazan (cambio 13).
- Las 16 colecciones del TRD (con `password_resets` y `refresh_tokens`, cambio 8) y sus índices están creados en las dos bases. Seed cargado: 35 prendas, 12 clientes y 16 pedidos sintéticos, landing, perfiles, publicaciones y dos usuarios de prueba.
- Migraciones aplicadas en las dos bases: `20261123120000-crear-colecciones-e-indices`, `20261123120100-cargar-estilos-colecciones-y-tipos` y `20261123190000-indice-gastos-de-documentos`. Esta última salió al integrar Finanzas: `documents` necesitaba `monto` y `categoria` (cambio 14) y un índice para sumar gastos por período.
- `npm run db:indexes:check` pasa las 13 consultas de referencia en dev y staging, sin COLLSCAN ni SORT en memoria.

Pendientes del área:

| Pendiente | Origen | Fecha |
|---|---|---|
| Respaldo diario con `mongodump` cifrado y retención de 7 días | PRD RNF-08, TRD §8 | Bloque 2 (27 al 30/11) |
| Prueba de restauración del respaldo en staging | TRD §8 | Antes del 02/12 |
| Consultas de reportes para el Core API | PRD, bloque 2 | 27 al 30/11 |
| Primer administrador real (`db:admin:create`); hoy solo existen los usuarios de prueba | TRD §5 | Cuando el responsable entregue el correo |
| IP de cada integrante y de Render en la lista de acceso de Atlas | `BASE_DE_DATOS.md` | Al desplegar el Core API |

## Pendientes generales

- Decisiones del responsable: botón «Guardar» y campo «Contraseña actual» del perfil (cambio 26), desplegable «Colección» del formulario de prenda (cambio 27), ortografía del wireframe (cambio 28) y contrato de `kpis` con 6 o 3 indicadores (cambio 20).
- Retirar `wf-dialog-cx-*` de `theme.css` y el valor por defecto `lg:wf-dialog-cx-723.5` de `Modal` cuando la ventana emergente de la tienda deje de usarlos; `wf-column-*` ya se retiró en el cambio 31.
- Assets de los gatos en mayor resolución: el gato con los brazos arriba (original de 1081 px) y el gato acostado (500 px) quedan por debajo del doble de su tamaño dibujado.
- `ImageUploadField` está duplicado en `features/admin/inventory/` y `features/admin/site-editor/`; hay que unificarlo.
- «Subir imágenes» del modal «Añadir producto» mide 4–5 px menos de ancho que en el SVG; el centro coincide.
- Probar en WebKit todo el sitio: el QA E2E final corrió solo en Chromium; el QA r3 de #27 sí cubrió el panel en WebKit 2272. Falta Safari real e iPhone.
- Configurar el ID real de GA4 (`VITE_GA4_MEASUREMENT_ID`); hoy solo se probó con un ID falso.
- La rama `develop` no tiene commits propios (la reemplazó `dev`, cambio 4); falta borrarla con el visto bueno del responsable.
- Staging en Vercel: resuelto el 30/11/2026 (ver «Integración y staging del 30/11/2026»).
- Producción (`main`) sigue sin tocarse: no está autorizada por el responsable.

## Hotfix redes sociales (26/11/2026)

En la sección «¡Nuestras Redes!» del inicio, al tocar las imágenes de las publicaciones ahora redirige a Instagram y TikTok en su respectiva sección, y los íconos de Instagram y TikTok se agrandan para ocupar ambas líneas del encabezado sin romper el diseño.

- `frontend/src/features/landing/SocialSection.jsx`: `PostLink` ahora enlaza siempre a `post.url` (la red social de la tarjeta) en lugar de la prenda vinculada; se eliminó la importación de `Link`, `useLocation` y `productHref`; los íconos de Instagram y TikTok pasan de `lg:size-[22.5px]` / `lg:h-[23.75px] lg:w-5` a `lg:size-[44px]` y `lg:h-[44px] lg:w-[44px]`.
- `frontend/src/features/landing/LandingPage.test.jsx`: el test de enlaces de redes ahora verifica que cada publicación lleve a `post.url` en lugar de `/?prenda=<slug>`.

Commit: `fix(redes): publicaciones de ¡Nuestras Redes! redirigen a Instagram y TikTok y se agrandan sus íconos`

## Vite para tunnel tryflare (26/11/2026)

- `frontend/vite.config.js`: agrega `host: true` y `allowedHosts: true` en `server` para permitir el levantamiento de tunnel con tryflare.

Commit: `fix(dev): permite host y allowedHosts en vite.config para tunnel con tryflare`

## Hotfix zoom de tarjetas en colecciones (26/11/2026)

El componente global `ProductCard` ya se reutiliza en catálogo y colecciones (`ProductGrid` pasa `variant="collection"`), pero el efecto de crecer al pasar el cursor solo estaba activo en catálogo. Ahora también aplica en las pantallas de colección.

- `frontend/src/features/catalog/ProductGrid.jsx`: `CARD_HOVER.collection` pasa de `''` a `HOVER_GROW_CLASS`, así `ProductCard` crece con el cursor en ambas pantallas sin romper el diseño.

Commit: `fix(catalogo): tarjetas crecen con el cursor también en pantallas de colección`

## Core API: Bloque 1 - Catálogo, taxonomías y Cloudinary (26/11/2026)

Implementación del Bloque 1 según el contrato del frontend y la documentación (Issue #49):
- `GET /api/productos`: responde `{ items, total, siguiente_cursor, filtros, facetas_talla }`, permitiendo filtrar por slug en estilo, colección y tipo sin 400. Paginación por cursor compuesta y estable según el orden seleccionado (`precio_asc`, `precio_desc`, `novedad`).
- `GET /api/productos/:id`: el campo de publicaciones vinculadas ahora se expone como `publicaciones`.
- `POST /api/productos/disponibilidad`: respeta el orden y la totalidad de los IDs recibidos, marcando prendas inexistentes o no publicadas como `vendida`.
- Panel: agrega `GET /api/admin/productos` (con `resumen` de inventario y protección de `costo` según el rol), `DELETE /api/admin/productos/:id` (con 409 si la prenda está asociada a un pedido) y `POST /api/admin/productos/imagenes` (subida a Cloudinary con `public_id` relativo).
- `POST /api/admin/productos`: generación automática de SKU secuencial si se omite, auto-generación de slug y sanitización de campos.
- Taxonomías del panel: agrega `GET /api/admin/estilos`, `/colecciones` y `/tipos` con auto-generación de slug en el alta y prevención de duplicados (409). Actualización en cascada de `estilo_id` en las prendas al mover una colección (D-04) y restricción para no borrar estilos con colecciones asociadas (409).
- Cloudinary: guarda y retorna el `public_id` relativo (`products/<id>`, `site/<id>`, `documents/<id>`).
- Suite de pruebas completa en `backend/test/catalog.test.js` (12 tests pasando).

## Core API: Bloque 2 - Sitio, redes y eventos (26/11/2026)

Implementación del Bloque 2 según el contrato del frontend y la documentación (Issue #49):
- `GET /api/sitio`: respuesta completa con `moneda`, `bloques` (`cloudinary_public_id`), `marcas`, `categorias_portada`, `colecciones_portada` filtradas por visibilidad y `perfiles` visibles.
- `GET` y `PATCH /api/admin/sitio`: soporte de «Mi página» en panel de administración para carrusel de marcas, colecciones de portada y destacado de prendas con límites validados.
- `PUT /api/admin/sitio/imagenes/:bloque`: soporte para campo `archivo` (o `imagen`) y validación de `texto_alternativo`.
- `/api/admin/redes/perfiles`: lista también perfiles ocultos para el admin y persiste `usuario` y `lema`.
- `GET /api/social/publicaciones`: expone `product_ids` como array de identificadores no poblados.
- `POST /api/eventos`: acepta los 5 eventos de analítica enviados por el cliente (`view_item_list`, `select_item`, `view_item`, `add_to_cart`, `begin_checkout`) respondiendo 204 sin 422.
- Suite de pruebas completa en `backend/test/siteSocialEvents.test.js` (6 tests pasando, 155 tests totales en verde).

## Core API: Bloque 3 - Pedidos y reservas (26/11/2026)

Implementación del Bloque 3 según el contrato del frontend y la documentación (Issue #49):
- `POST /api/pedidos`: respuesta expone `whatsapp_url` y omite `costo_unitario` y teléfono del cliente (incluso en reintentos con `Idempotency-Key`).
- Conflicto de reserva (409): detalles devueltos en `details.ids` (`NO_DISPONIBLE`) que es lo que lee el frontend.
- Ganancia y costos: prendas sin costo no se asignan a 0 (`null` en lugar de 0) evitando inflar la ganancia neta.
- `reservaJob`: liberación de reservas cancela órdenes expiradas y asegura que no queden pendientes infinitamente si otra persona re-reserva una prenda; además el cambio de estado solo altera prendas de la orden correspondiente.
- Suite de pruebas completa en `backend/test/orders.test.js` (8 tests pasando, 157 tests totales en verde).

## Core API: Bloque 4 - Finanzas, reportes, dashboard y asistente (26/11/2026)

Implementación del Bloque 4 según el contrato del frontend y la documentación (Issue #49):
- Política de contraseñas única: unificada a mínimo 8 caracteres (subida a 12 en v1.4.1) con mayúscula y minúscula compartida por `@vintagitozzz/database`, `backend` y `frontend` (Issue #49).
- `POST /api/admin/documentos`: recibe archivo en el campo `archivo` (o `documento`), valida y persiste `monto` (mayor que 0) y `categoria` en `BusinessDocument`.
- `GET /api/admin/reportes/:tipo`: soporta el reporte `finanzas` calculando KPIs, serie semanal de ingresos/gastos, gastos por categoría, movimientos de filas y resumen. Respuesta 404 (`NO_ENCONTRADO`) para reportes desconocidos (en vez de 400). Exportación CSV con BOM UTF-8, delimitador `;` y nombre `finanzas-<desde>_<hasta>.csv` con sanitización de inyección de fórmulas.
- `POST /api/admin/importar/ventas`: soporta importación de CSV de ventas históricas sin requerir `cliente_id`, `product_id` ni `sku` (campo `sku` nullable en `orderItemSchema`), y omite la clave `idempotency_key` para cumplir con el índice parcial único.
- `GET /api/admin/dashboard`: acepta rango con `desde` y `hasta` (422 ante periodo inválido) y entrega la estructura de resumen consumida por el panel (`periodo`, `periodo_anterior`, `kpis` con ventas, ganancia excluyendo sin costo, pedidos pendientes, prendas disponibles, sell-through y prendas antiguas >60 días, `ventas_semanales` e `inventario`).
- `POST /api/admin/asistente`: valida mensaje obligatorio no vacío (422), responde 503 `IA_NO_DISPONIBLE` si `FEATURE_ASISTENTE` está inactivo, rechaza consultas sobre datos personales de clientes (RNF-07) listando las 11 consultas disponibles, y responde a las consultas del catálogo cerrado con texto y tabla estructurada según el contrato.
- Suite de pruebas completa en `backend/test/adminFinance.test.js` (16 tests pasando, 173 tests totales en verde en backend).

## Core API: Integridad de datos y preparación para producción (27/11/2026)

Implementación y resolución de todas las brechas de integridad identificadas en el Issue #52:
- **Transacciones y ciclo de vida de pedidos**: `PedidoService.cambiarEstado` y `ReservaService.extender` ejecutados en transacciones de MongoDB. Verificación estricta de que cada prenda mantenga `reservado_orden: orden._id` antes de confirmar o pagar, impidiendo que acciones de pedidos antiguos modifiquen reservas nuevas. Concurrencia optimista sobre el estado de la orden y registro en `historial_estados`.
- **Idempotencia bajo concurrencia**: Soporte para peticiones concurrentes idénticas recuperando la orden ganadora con 200 en vez de un 409 genérico. Detección y rechazo con 409 (`IDEMPOTENCIA_CONFLICTO`) cuando se reutiliza una clave existente con parámetros distintos, sin crear pedidos secundarios.
- **Reportes estadísticos**: `ReporteService._reporteDiasHastaVenta` calcula la mediana de días (`mediana_dias`) y admite filtros por fechas y taxonomías. `ReporteService._reporteSellThrough` calcula el porcentaje únicamente sobre prendas con `estado_publicacion: 'publicada'` (excluyendo borradores y programadas).
- **Validación Zod y protección de modelos**: Integración de esquemas Zod en rutas administrativas (`adminRoutes.js`) y lista blanca estricta de campos editables en `ProductoService`, protegiendo `costo` (solo editable por admin) y campos críticos de inventario.
- **Cloudinary y eliminación segura de documentos**: Eliminación en memoria de metadatos EXIF (segmentos APP1 de JPEG) y parámetro `strip_profile` en subidas. En `DocumentoService.eliminar`, ante fallos de Cloudinary el registro en MongoDB se preserva para reintentos y se propaga el error (502).
- **Confiabilidad de Jobs y Microservicio de IA**: Implementación de bloqueo distribuido en `job_locks` (MongoDB) para evitar ejecuciones concurrentes entre instancias. Ejecución inmediata al inicio de la aplicación para mitigar períodos de suspensión en Render Free. Método `verificarSalud()` en `PrediccionService` y documentación de la arquitectura del microservicio de IA externo.
- Suite de pruebas de regresión completa en `backend/test/integrityIssue52.test.js` (12 tests pasando, 188 tests totales en verde en el workspace backend).

## Core API: Integridad de datos, concurrencia y preparación para producción (27/11/2026)

Resolución completa de las tareas de integridad y preparación para producción (Issue #52):
- **Integridad del ciclo de vida de pedidos (P0)**:
  - Transacciones atómicas de MongoDB en `PedidoService.cambiarEstado` y `ReservaService.extender`.
  - Verificación estricta de pertenencia de inventario: antes de confirmar o pagar, se comprueba que cada prenda conserve `reservado_orden: orden._id`. Si una prenda fue re-reservada o liberada, la transición se rechaza con 409 `CONFLICTO_INVENTARIO`.
  - Cancelación segura: cancelar un pedido antiguo únicamente libera prendas que todavía tengan asociado `reservado_orden` a ese pedido, sin tocar reservas nuevas.
  - Concurrencia optimista sobre el estado de la orden contra solicitudes concurrentes duplicadas.
- **Idempotencia bajo concurrencia (P0)**:
  - Recuperación resiliente en `POST /api/pedidos`: ante colisiones de clave por concurrencia en el índice único parcial o bloqueo de reserva, la solicitud secundaria recupera el pedido creado y responde 200/201 con la misma orden.
  - Detección de cargas inconsistentes: reutilizar una `Idempotency-Key` existente con prendas o datos diferentes responde 409 `IDEMPOTENCIA_CONFLICTO` sin generar una segunda orden.
- **Reportes y métricas (P1)**:
  - `dias_hasta_venta`: calcula la mediana matemática exacta (`mediana_dias`) en lugar del promedio simple, aceptando filtros de periodo, estilo, colección y tipo.
  - `sell_through`: calcula las ventas estrictamente sobre prendas con `estado_publicacion: 'publicada'`, excluyendo borradores y publicaciones programadas.
- **Validación de entradas y protección contra asignación masiva (P1)**:
  - Esquemas Zod incorporados para parámetros, query y body en rutas administrativas (pedidos, productos, taxonomías, reportes).
  - Lista blanca estricta de campos editables en `ProductoService.editar` y `crear`; campos de estado de stock, SKU y reservado protegidos, y `costo` restringido exclusivamente al rol `admin`.
- **Controles de archivos y Cloudinary (P1)**:
  - Eliminación de metadatos EXIF de imágenes (segmento APP1 en buffers JPEG mediante `stripExif`) antes del almacenamiento en Cloudinary (TRD §4.7), complementado con `strip_profile` e `image_metadata: false`.
  - Resiliencia en `DocumentoService.eliminar`: ante fallos de conexión o errores en Cloudinary, el registro en MongoDB no se elimina y se propaga un error 502, dejando el documento recuperable para reintento.
- **Confiabilidad de Jobs e integración de IA (P1)**:
  - Implementación de bloqueo distribuido en MongoDB (`job_locks`) para prevenir ejecuciones duplicadas en entornos con múltiples réplicas.
  - Ejecución inmediata al arranque del servidor de la limpieza de reservas y publicación programada para mitigar suspensión en Render Free.
  - Documentación de la integración externa de `ai-service` (microservicio FastAPI de Brian Serrudo), health check `verificarSalud()` y degradación tolerante a fallos.
- **Suite de pruebas de regresión y cobertura**:
  - Nuevas pruebas de integración y concurrencia en `backend/test/integrityIssue52.test.js` (12 tests nuevos).
  - 188 / 188 pruebas pasando en verde en `@vintagitozzz/backend`.
  - Linter en 0 errores en todos los workspaces.

## Integración y staging del 30/11/2026

El 30/11 entraron a `dev` estos PR. Los de la tarde (#74, #75, #77 y #78) se fusionaron por pedido del responsable con
CI verde y verificación de integración en #76; #74 y #78 quedaron con las fases 2 a 4 pendientes.

| Unidad | PR | Rama | Estado |
|---|---|---|---|
| Acerca de Nosotros móvil y llamado de escritorio | #57 | feat/acerca-de-nosotros-movil | Fusionado en `dev` (`c710b12`) |
| Predicción y asistente con el servicio de IA | #58 | feat/backend-ia-integracion | Fusionado en `dev` (`e90db88`) |
| Validadores de esquema y seed sintético | #59 | feat/datos-atlas-seed-sintetico | Fusionado en `dev` (`e67abd0`) |
| Microservicio FastAPI de pronóstico y asistente | #60 | feat/ai-service | Fusionado en `dev` (`866872c`) |
| Compra a GA4 por Measurement Protocol | #61 | feat/ga4-purchase-mp | Fusionado en `dev` (`faa1be7`) |
| SEO del Core API: render para bots, JSON-LD y sitemap | #62 | feat/seo-backend | Fusionado en `dev` (`4e4d3ee`) |
| 409 al reservar la misma prenda a la vez | #63 | fix/reserva-conflicto-escritura | Fusionado en `dev` (`d59f345`) |
| SEO del frontend: `SeoHead`, canonical, `robots.txt` y rutas de Vercel | #64 | feat/seo-frontend | Fusionado en `dev` (`18d9f91`) |
| Panel alineado a los 9 wireframes de SUPER ADMIN | #65 | feat/panel-wireframes | Fusionado en `dev` (`b27b108`) |
| Consent Mode v2 y eventos GA4 | #66 | feat/ga4-frontend | Fusionado en `dev` (`aaa900d`) |
| Catálogo y Colección sobre el lienzo móvil | #67 | feat/catalogo-colecciones-movil | Fusionado en `dev` (`ef37a21`) |
| Portada, barra y pie móviles (cambio 43) | #68 | feat/movil-base-home | Fusionado en `dev` (`f194a30`) |
| Una sola constante `PAGE_SIZE` en el panel | #69 | refactor/page-size-admin | Fusionado en `dev` (`c8a81ee`) |
| Feed de Merchant Center, políticas comerciales e IndexNow | #70 | feat/seo-merchant | Fusionado en `dev` (`eafa49a`) |
| Escritorio con las medidas previas y `focus-stroke` | #71 | fix/dimensiones-escritorio | Fusionado en `dev` (`9ad5318`) |
| Seed con las fotos de los wireframes, sin GPS | #72 | fix/seed-fotos-wireframes | Fusionado en `dev` (`5818487`) |
| Ventana de la prenda en móvil | #73 | fix/ventana-prenda-movil | Fusionado en `dev` (`5ccd863`) |
| Animaciones de los carruseles con equivalentes táctiles | #74 | fix/animaciones-carruseles | Fusionado en `dev` (`294104c`) |
| Capturas de perfil en «¡Nuestras Redes!» (cambio 44) | #75 | feat/redes-capturas | Fusionado en `dev` (`73d4b28`) |
| Hallazgos de la QA de #73 | #77 | fix/ventana-prenda-movil-qa | Fusionado en `dev` (`e5384fb`) |
| Cascada de «Nuestras Colecciones» | #78 | feat/colecciones-carrusel | Fusionado en `dev` (`912b5d2`) |
| Documentación de entrega v1.4.1 | #55 | docs/entrega-v141 | Lista para revisión, rebasada sobre `912b5d2` |

Lo que cambia para la documentación:

- **Cambio 43** (#57, #67, #68, #73 y #77): bajo lg, cada página con wireframe móvil se dibuja sobre su lienzo de 892 px
  (`mobile-canvas`). Varios tests lo citaban y no estaba escrito; ahora está en `CAMBIOS_PRD_TRD.md` y en `DISENO.md`.
- **#71**: desde lg las vistas públicas vuelven a las medidas de `f3f8e1a` donde la versión móvil las había corrido
  (relleno del banner de colección, ícono del carrito, interlineado de «Categorías»). Las tarjetas de colección
  recortadas muestran el foco con `focus-stroke`.
- **#72**: Acerca de, Chompas y Deportivos usan las fotos de sus wireframes con public_id propio. Las 127 fotos de
  `vintagitozzz/dev` se volvieron a subir sin metadatos, GPS incluido. Advertencias del PR: las fotos de grupo de
  Acerca de tienen origen dudoso y conviene reemplazarlas antes de producción; las bases ya sembradas no cambian solas,
  porque el seed solo inserta lo que falta; `scripts/cloudinary/upload-media.sh` sigue subiendo los originales sin
  quitar metadatos.
- **#74 y #78**: los carruseles ya no cortan las transiciones y un toque no los deja pausados. Cada efecto de cursor
  tiene su equivalente táctil con `active:`, y la cascada de colecciones rota sola (`DISENO.md`, «Movimiento»).
- **#75, cambio 44**: `social_links.captura` y la migración `20261202120000-capturas-de-perfiles-sociales`.
- **#70, cambio 45**: bloque `politicas_comerciales`, migración `20261201120000-politicas-comerciales`, feed de Merchant
  Center e IndexNow (`SEO.md`).
- **`docs/api`**: el contrato del panel ya trae `politicas_comerciales` en `PATCH /api/admin/sitio` (#70). La captura
  de perfil viaja en `GET /api/sitio`, que es del TRD §4 y no de este OpenAPI; queda escrita en el cambio 44.

Staging: el mismo día se promovió `912b5d2` a la rama `staging` (Render Core API e IA, preview de Vercel con alias
`vintagitozzz-staging.vercel.app` y Atlas `vintagitozzz_staging` con las dos migraciones nuevas). El E2E dio 13 de 14
pasos en verde. Falló uno: en WebKit la sesión del panel se pierde al recargar, porque la cookie de refresh es de
terceros entre `vercel.app` y `onrender.com`. Necesita un PR a `dev`. Producción no se tocó.
