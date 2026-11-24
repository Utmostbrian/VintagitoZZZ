# Bitácora del flujo de agentes

Registro de cada vuelta del flujo (entendimiento, construcción, limpieza, ciberseguridad, QA y CI/CD hasta `dev`). Producción queda fuera: solo se toca con autorización explícita del responsable, que no se ha dado.

Los reportes completos de seguridad y QA están publicados como comentarios en cada PR.

## Estado al 23/11/2026, 18:30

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
| Mi página: selector de destacados | #19 | feat/panel-mi-pagina | QA en curso sobre `a1a63cb` |
| Cruz `fokin_x` en la huella de cierre | #22 | feat/fokin-x | QA pendiente |
| Fidelidad de las páginas públicas | — | fix/fidelidad-publica | En construcción |
| Fidelidad del panel | — | fix/fidelidad-panel | En construcción |
| Aviso de cookies | — | feat/cookies-y-faltantes | Pausado: espera decisiones del responsable |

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
| Menos zoom | Escala global 0,85 desde 1024 px, definida en una sola variable (`--design-scale`). Debajo de 1024 px se mantiene en 1 para no bajar los objetivos táctiles de 44 px. |
| «Algunos de Nuestros Favoritos» más rápido y con transición de cartas | El cambio de prenda pasa de 4 s a 2,5 s. La transición de unos 600 ms anima `transform` y `opacity` en la carta y `clip-path` en el recorte de la foto. En reposo las medidas siguen siendo las del wireframe. |
| Aviso de cookies del wireframe `cookies.svg` | Vuelve el aviso, que el cambio 7 había quitado. GA4 se carga solo después de «Aceptar» y solo si existe `VITE_GA4_MEASUREMENT_ID`. |

### Decisiones pendientes del responsable

| Tema | Detalle |
|---|---|
| Posición del aviso de cookies | El wireframe dibuja la tarjeta sin la página. Propuesta: fija abajo y centrada, sin fondo oscurecido. |
| Botones del aviso | Rectángulo de 227×51, que con el trazo de 2 px se ve de 229×53. Propuesta: caja de 227×51 con el trazo por fuera. |
| Botón «Guardar» y campo «Contraseña actual» del perfil | No están en el wireframe, pero sin ellos no se puede guardar ni cambiar la clave con seguridad. Siguen en la app. |
| Desplegable «Colección» en el formulario de producto | Los wireframes Añadir/editar producto y Elegir colección de la prenda se contradicen. |
| Ortografía del wireframe | El wireframe dice «codigo», «Recuerdame» y «Olvidaste tu contraseña?». La app mantiene la ortografía correcta. |

Higiene de git: la coautoría de un asistente sigue en diez commits de `dev`. La protección contra force push impide reescribir `dev`; en su lugar, el job `atribucion` del CI y un hook `commit-msg` local evitan commits nuevos con esa coautoría.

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

- La rama `develop` no tiene commits propios (la reemplazó `dev`, cambio 4); falta borrarla con el visto bueno del responsable.
- Staging en Vercel: no existe proyecto; espera la sesión del responsable.
- Producción (`main`) sigue sin tocarse: requiere autorización explícita del responsable.
