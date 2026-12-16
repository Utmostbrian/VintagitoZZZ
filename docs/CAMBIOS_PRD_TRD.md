# Cambios y decisiones vigentes del PRD y del TRD (sobre la v1.4)

Este documento registra las decisiones y cambios que surgieron durante la construcción y la
alineación del frontend, Core API y base de datos. Cada entrada indica la sección afectada y su
estado vigente. Las decisiones identificadas como supuestos siguen sujetas a confirmación del cliente;
las implementaciones se verifican contra el código y las pruebas del repositorio.

| # | Documento y sección | Cambio | Estado |
|---|---|---|---|
| 1 | TRD §4 (contratos de API) | Endpoints del panel que piden los wireframes y no están en el TRD | Todos implementados en el Core API y el mock |
| 2 | TRD §4 y §8, PRD (recuperar contraseña) | Envío del código de recuperación por correo con Brevo | Implementado en el Core API |
| 3 | PRD P-01 (portada) | «Algunos de Nuestros Favoritos» y la franja de marcas como carruseles en loop | Implementado |
| 4 | TRD §8 (control de versiones) | Rama de integración `dev` en lugar de `develop` | Aplicado en el repositorio |
| 5 | PRD (inventario) y TRD (modelo `products`) | Datos que no venían en el inventario del cliente | Pendiente del cliente |
| 6 | PRD (pendiente «Nombres de estilos, colecciones y tipos de prenda») y TRD §3 (`estilos`) | Las colecciones son las de los wireframes | Decidido el 23/11/2026 |
| 7 | PRD y TRD en lo que los wireframes no dibujan | Solo existe la interfaz de los wireframes | Decidido el 23/11/2026 |
| 8 | TRD §3 (modelo de datos) | Colecciones `password_resets` y `refresh_tokens` | Implementado en `database/` |
| 9 | TRD §3 (`products`) | Campo `slug` único en la prenda | Implementado en `database/` |
| 10 | TRD §3 (índices de `orders`) | Índice único de `idempotency_key` parcial | Implementado en `database/` |
| 11 | TRD §3 (`site_content`, `social_links`, `social_posts`) | Campos que trae `seed/site.json` y el TRD no lista | Implementado en `database/` |
| 12 | TRD §3 (índices de `products`) | Índices del catálogo sin filtros y por precio, con el SKU como desempate | Implementado en `database/` |
| 13 | TRD §8 (entornos) y PRD §6 | Solo dev y staging en Atlas; producción bloqueada | Decidido el 23/11/2026 |
| 14 | TRD §3 (`documents`) y §4 (reportes) | `monto` y `categoria` en `documents` y reporte `finanzas` para P-11 | Implementado en database, Core API y mock |
| 15 | PRD P-01 (portada) y cambio 3 | Los carruseles no llevan botón de pausa ni de reproducir | Implementado el 23/11/2026 |
| 16 | PRD (carrito) y barra superior pública | El ícono del carrito no muestra el número de prendas | Implementado el 23/11/2026 |
| 17 | PRD P-01 (portada) y cambio 3 | «Algunos de Nuestros Favoritos» cambia cada 2,5 s con transición de cartas | Implementado el 23/11/2026 |
| 18 | PRD RNF-03 (adaptación a pantallas) y regla de medidas de `DISENO.md` | Escala 0,67 desde lg (reemplaza la 0,85 del mismo día) | Implementado el 23/11/2026 |
| 19 | PRD (navegación por estilo) y cambio 7 | Desplegable de «Colecciones» dentro de una colección | Implementado el 23/11/2026 |
| 20 | PRD RF-27, P-09 y criterio de aceptación de KPI | Inicio pasa de 6 a 3 indicadores, sin variación frente al período anterior | Implementado el 23/11/2026 |
| 21 | PRD RF-27 y P-09 (dona de inventario) | La dona muestra solo Disponibles y Agotados; las reservadas cuentan como disponibles | Implementado el 23/11/2026 |
| 22 | PRD P-09 (gráfico de ventas) | Puntos y leyenda del gráfico con la huella `pata.webp` | Implementado el 23/11/2026 |
| 23 | PRD P-09 y P-13 (vista en vivo) | La vista en vivo es la tienda de escritorio reducida al recuadro, con una sola cabecera «Actualizar» / «Abrir» | Implementado el 23/11/2026 |
| 24 | PRD P-09 (accesos rápidos) | Íconos de los accesos rápidos trazados del wireframe | Implementado el 23/11/2026 |
| 25 | PRD P-08 (acceso al panel) y barra lateral de P-09 a P-14 | Medidas del wireframe en las cuatro pantallas de acceso y en «Cerrar sesión» | Implementado el 23/11/2026 |
| 26 | PRD (perfil del administrador) y TRD §4 (`PATCH /api/auth/perfil`) | Botón «Guardar» y campo «Contraseña actual» del menú del perfil, que el wireframe no dibuja | Pendiente de decisión del responsable |
| 27 | PRD RF-16 y P-10 (formulario de prenda) | Desplegable «Colección» del formulario de prenda, en el que los wireframes se contradicen | Pendiente de decisión del responsable |
| 28 | PRD P-08 (textos de acceso) y 404 (cambio 41) | Ortografía de «codigo», «Recuerdame» y «Olvidaste tu contraseña?» del wireframe, y de «pagina», «intentelo» y «mas» en la 404 | Pendiente de decisión del responsable |
| 29 | PRD P-09 a P-14 (medidas del panel) | Fidelidad estricta del panel contra el SVG con tolerancia de ±1 px | Implementado el 23/11/2026 |
| 30 | TRD §5 (analítica tras consentimiento), RNF-07 y cambio 7 | Aviso de cookies del wireframe «cookies» y GA4 solo tras «Aceptar» | Implementado el 24/11/2026 |
| 31 | PRD P-09 a P-14 (panel) y cambio 29 | Panel a pantalla completa y modales anclados a su wireframe | Implementado el 24/11/2026 |
| 32 | PRD P-01 a P-07 (páginas públicas) y cambio 18 | Columnas fluidas en las páginas públicas y ficha de prenda sin centrar | Implementado el 24/11/2026 |
| 33 | PRD P-09, P-12 y P-11 (KPI del panel) y cambio 31 | KPI del panel idénticos a sus wireframes, con los íconos de Assets/ICONOS | Implementado el 24/11/2026 |
| 34 | PRD RF-02 y P-02 (filtro «Categorías») y cambio 19 | «Categorías» abre la caja de despliegue de los wireframes y no el menú nativo del sistema | Implementado el 24/11/2026 |
| 35 | RNF de usabilidad y DISENO.md «Movimiento» | Fundidos suaves al abrir y cerrar ventanas, desplegables, páginas y fotos | Implementado el 24/11/2026 |
| 36 | PRD P-09 (vista en vivo) y cambio 23 | Barra de desplazamiento del wireframe 01 · Inicio en la vista en vivo del panel | Implementado el 24/11/2026 |
| 37 | PRD RF-28 (pie) y P-01 (menú «Colecciones») y cambio 35 | Los enlaces del pie y «Colecciones» del menú llevan a su destino con desplazamiento animado; el desplegable de colecciones también se abre en el inicio | Implementado el 24/11/2026 |
| 38 | TRD §3 (`collections.portada`) y PRD P-02 por estilo | La portada de la colección es la foto del banner de su página y puede ser un recurso de `/assets/` | Implementado el 24/11/2026 |
| 40 | PRD P-08 a P-14 (acceso y panel), cambios 18 y 31 | Panel y pantallas de acceso escalados al ancho de la ventana sobre el lienzo de su SVG, en lugar de 0,67 con columnas fluidas | Implementado el 24/11/2026 |
| 41 | Excepción del cambio 7 (página 404) | La 404 sigue el wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA»: sin barra ni pie, con el botón «Volver al inicio» del wireframe | Implementado el 24/11/2026 |

## 1. Endpoints adicionales del panel

**Hoy:** el TRD v1.4 no lista endpoints para recuperar la contraseña, editar el perfil, guardar
«Mi página» ni subir fotos de una prenda, aunque los wireframes del panel tienen esas pantallas.

**Propuesta:** incorporar al TRD §4 el contrato de
[`docs/api/openapi-panel-adicional.yaml`](api/openapi-panel-adicional.yaml):

- `POST /api/auth/recuperar`, `POST /api/auth/recuperar/verificar`, `POST /api/auth/recuperar/cambiar`
- `PATCH /api/auth/perfil`
- `GET /api/admin/sitio` y `PATCH /api/admin/sitio`
- `POST /api/admin/productos/imagenes`

**Estado en el Core API (v1.4.1):** todas las operaciones de la lista están implementadas: recuperación de contraseña,
`PATCH /api/auth/perfil`, `GET` y `PATCH /api/admin/sitio` y `POST /api/admin/productos/imagenes`. Contrato,
panel, mock y Core API exigen 12 caracteres (`MIN_PASSWORD_LENGTH` de `database/`) con mayúscula y minúscula.
El estado de cada operación está en `x-estado-core-api` del YAML.

## 2. Código de recuperación por correo con Brevo

**Hoy:** el TRD no dice cómo se entrega el código de 6 dígitos de «Olvidaste tu contraseña». El
wireframe pide el correo («Ingresa tu correo electrónico y recibe un código») y luego muestra seis
casillas y «Reenviar».

**Se evaluó y se descartó:**

| Opción | Por qué no |
|---|---|
| phone.email (SMS o correo) | Su sitio anuncia el cierre del servicio desde el 1 de diciembre de 2025. El SMS gratis solo cubre India, EE. UU. y Canadá; el plan gratuito dura 6 meses y su ventana reemplaza las pantallas del wireframe. |
| SMS a Bolivia (+591) | No se encontró ningún proveedor con SMS gratis permanente para Bolivia: Firebase exige el plan Blaze para SMS y los demás (Message Central, D7, Prelude, Plivo, SMS.to) cobran por mensaje después de un crédito de prueba. Además, Tigo exige registrar el remitente. |
| WhatsApp Cloud API | Las plantillas de autenticación se cobran por mensaje en «Resto de Latinoamérica». |
| Telegram Gateway | Cobra por código (solo es gratis enviarse códigos a uno mismo) y obliga a usar Telegram. |

**Propuesta:** el Core API genera el código y lo envía por correo con la API transaccional de
**Brevo**, en su plan gratuito: 300 correos por día, sin vencimiento y sin tarjeta. El panel tiene
pocos usuarios, así que el tope sobra y el costo del MVP sigue en $0.

Reglas que ya fija el contrato y se mantienen:

- El código es de 6 dígitos, vence a los 10 minutos y se invalida tras 5 intentos fallidos.
- `POST /api/auth/recuperar` responde `202` exista o no el correo, para no revelar cuentas.
- El reenvío usa el mismo endpoint con el límite de peticiones de `/api/auth/*`.
- La base guarda solo el hash del código, nunca el código en claro.

Variables nuevas del Core API (TRD §8, configuración por entorno): `BREVO_API_KEY` (secreto, solo
en el servidor), `MAIL_FROM` (remitente verificado en Brevo) y `RESET_CODE_TTL_MIN` (10). El
frontend no cambia: llama a los mismos tres endpoints y nunca conoce la clave de Brevo.

**Estado en el Core API:** implementado en `PasswordRecoveryService` y `mailService`. Además de las tres
variables, el servidor valida `RESET_CODE_MAX_INTENTOS`, y `BREVO_API_KEY` y `MAIL_FROM` son obligatorias
para arrancar.

Si más adelante el negocio quiere SMS, el mismo contrato admite cambiar el canal en el servidor,
con el costo por mensaje de cualquiera de los proveedores de la tabla.

## 3. Carruseles en loop en la portada

**Hoy:** el PRD describe «Algunos de Nuestros Favoritos» como una sección de destacados y la franja
de marcas como un listado, sin movimiento.

**Propuesta:**

- **Favoritos:** carrusel en abanico como en el wireframe Home, que avanza solo y vuelve a la
  primera prenda después de la última. Tocar una tarjeta lateral la trae al centro; la central abre
  la ficha. Cambia cada 2,5 s con una transición de cartas (cambio 17). Se detiene con el puntero o
  el foco dentro; no lleva botón de pausa porque el wireframe no lo dibuja (cambio 15). Con «reducir
  movimiento» no avanza solo ni anima el cambio.
- **Marcas:** franja inclinada que se desplaza en loop continuo, se detiene bajo el puntero y
  queda quieta con «reducir movimiento».

## 4. Rama de integración `dev`

**Hoy:** el TRD §8 define GitFlow simplificado con `main`, `develop` y `feature/*`.

**Propuesta:** `main` (producción, solo con permiso explícito del responsable), `dev` (integración,
entorno `dev` de GitHub, rama por defecto) y `feat/<modulo>`. Staging (entorno `Staging`) recibe lo
que se promueve desde `dev`. Los entornos de GitHub `dev`, `Staging` y `Production` ya existen en el
repositorio.

## 5. Datos pendientes del inventario

**Hoy:** el PRD pide talla, medidas, condición y costo por prenda, pero el inventario del cliente no
los trae.

**Propuesta:** el modelo `products` los acepta vacíos (`null`) hasta que el cliente los cargue desde
el panel, y la ficha pública no muestra los que falten. Las henley y los shorts cargo no estaban en
ninguna carpeta de colección: el equipo les asignó estilo y el cliente debe validarlo.

## 6. Colecciones definidas por los wireframes

**Hoy:** el PRD v1.4 deja los nombres de estilos y colecciones al cliente, usa streetwear y old money
como ejemplos y pide la primera lista antes del 23 de noviembre.

**Decisión del responsable (23/11/2026):** las colecciones son las que muestran los wireframes del
equipo UI/UX.

| Colección | Dónde aparece en los wireframes |
|---|---|
| Deportivos | Página «Colección Deportivos», tarjeta en «Nuestras Colecciones» de la portada y filtro del catálogo |
| Old Money | Página «Colección Old Money», tarjeta en la portada y filtro del catálogo |
| Streetwear | Página «Colección Streetwear», tarjeta en la portada y filtro del catálogo |
| Vintage | Página «Colección Vintage», tarjeta en la portada y filtro del catálogo |
| Y2K | Inactivo desde el 12/12/2026 (cambio 50): fuera del filtro del catálogo, la portada, el menú «Colecciones», su página y el sitemap. Antes tuvo página, tarjeta y menú (cambio 45) y 10 prendas (cambio 47) |

El chip «Henley» del wireframe Ventana emergente no es una colección: en el wireframe del catálogo
ese lugar lo ocupa Vintage, y henley es un tipo de prenda del inventario (ver el cambio 5).

**Propuesta:**

- **PRD:** reemplazar el pendiente «Nombres de estilos, colecciones y tipos de prenda» por esta
  lista. El panel sigue permitiendo crear y renombrar estilos y colecciones (RF-16).
- **TRD §3:** los datos iniciales de `estilos` son estos cinco; `seed/catalog.json` ya los trae y
  `colecciones_portada` de `seed/site.json` lista las cuatro de la portada en el orden del wireframe
  (Streetwear, Deportivos, Vintage, Old Money).
- **Panel (wireframe «Añadir colección»):** el diálogo solo pide imagen y nombre. Como cada
  colección es su estilo, el `estilo_id` que exige el TRD §3 se toma del estilo con el mismo nombre
  (sin distinguir mayúsculas ni tildes) o se crea uno con ese nombre.

## 7. Solo existe la interfaz de los wireframes

**Decisión del responsable (23/11/2026, regla obligatoria):** no se crean pantallas, ventanas
emergentes, desplegables ni estados visuales que no estén en los wireframes, no queda nada sin uso,
y medidas, posiciones, rotaciones y recortes son los del SVG de cada wireframe. Lo que el PRD o el
TRD piden y los wireframes no dibujan sale de la interfaz:

| Pieza que se quita | Lo pedía | Qué queda |
|---|---|---|
| Aviso de cookies (revertido por el cambio 30) | TRD §5 (analítica tras consentimiento) | Sin GA4. Los eventos propios (`POST /api/eventos`) se envían sin cookies ni identificadores del dispositivo, así que no necesitan aviso. |
| Panel lateral «Filtros» (talla, precio y otros) | PRD RF-05 | Los filtros del wireframe Catálogo: desplegable «Categorías» (tipo de prenda) y chips de colección. |
| Página índice `/colecciones` | Navegación por estilo (PRD) | El enlace «Colecciones» del menú lleva a «Nuestras Colecciones» de la portada; cada colección conserva su página y, dentro de ella, el triángulo abre el desplegable del cambio 19. |
| `/dev/ui-kit` | Herramienta interna | Se borra. |
| Menú desplegable móvil del sitio y del panel | RNF-03 | Los mismos elementos del wireframe se reacomodan en el ancho del celular, sin piezas nuevas. |
| Avisos flotantes (toasts) | Sin requisito | La confirmación es la que dibuja el wireframe (por ejemplo «Ventana guardar» en Mi página o la prenda que aparece en el carrito). |
| Esqueletos de carga y bloques de error con ilustración | TRD §7 (arranque en frío) | Una línea de texto con la tipografía del wireframe mientras carga o si falla. |
| Aviso visible de prenda que dejó de estar disponible y de prenda agregada desde «Prendas que te pueden interesar» | PRD RF-08 y RF-11 («la pantalla nombra la prenda perdida»), RNF-04 | La prenda sale de la lista; el texto del aviso se anuncia al lector de pantalla (`role="status"`). |
| Botón para agregar una red y edición de publicaciones (agregar, ocultar, reordenar y vincular prendas) en Redes sociales | PRD RF-28, TRD `SocialService.vincular` y `/api/admin/social/publicaciones` | Los dos campos del wireframe P-13 con «Editar» y «Quitar», «Guardar cambios» y la «Vista en vivo» con las publicaciones que guarda el job de Instagram. |
| Periodo, tabla de datos, lista aparte de consultas disponibles y enlace «Ver reporte» bajo la respuesta del Chat IA | PRD RF-24 («periodo y enlace al reporte»), TRD §4.4 | La burbuja «Asistente» lleva solo texto: la cifra va en el texto y las consultas sugeridas, como líneas del mismo texto. La lista de conversaciones nombra la sección del reporte junto a la hora. |
| Enlace «Ver reportes» en el aviso de asistente no disponible | RNF-09 | Una línea de texto que remite a los reportes; el campo de mensaje sigue activo. |
| Textos de estado vacío en la columna «Conversaciones» | Sin requisito | La columna queda como en el wireframe: título, buscador y «+ Nueva conversación». |

**Excepción (decisión del responsable, 23/11/2026):** la página 404 se mantiene para toda ruta
desconocida. Desde el 24/11/2026 tiene wireframe propio y se dibuja como él (cambio 41).

**Propuesta:** el PRD retira esos requisitos de la interfaz o el equipo UI los dibuja; si se dibujan,
se construyen tal cual.

El paso de datos del pedido (nombre, teléfono y aviso de privacidad) y la confirmación con el enlace de
WhatsApp no están dibujados, pero sin ellos no hay pedido (RF-09). Se conservan dentro de la
tarjeta «Producto» y del ticket del wireframe CARRITO, con sus medidas, hasta que el equipo UI los dibuje.

## 8. Colecciones de autenticación

**Hoy:** el TRD §3 no tiene dónde guardar el código de recuperación (cambio 2) ni los refresh tokens,
aunque el §4 pide que `/api/auth/refresh` rote el token y responda `401` si «ya se usó».

**Propuesta:** dos colecciones con índice TTL sobre `expira_en`, que borra solo lo vencido:

| Colección | Campos | Reglas |
|---|---|---|
| `password_resets` | `user_id`, `codigo_hash`, `intentos`, `expira_en`, `usado_en` | Código de 6 dígitos con argon2id, nunca en claro. Vence a los 10 minutos y se invalida tras 5 intentos. |
| `refresh_tokens` | `user_id`, `token_hash`, `expira_en`, `revocado_en`, `reemplazado_por` | SHA-256 del token con índice único. Al rotar, el anterior queda revocado y apunta al nuevo. |

## 9. `slug` de la prenda

**Hoy:** la colección `products` del TRD no tiene `slug`, pero el frontend abre la ficha con
`?prenda=<slug>` y `seed/catalog.json` ya trae uno por prenda.

**Propuesta:** `products.slug` en minúsculas con índice único (`slug_unique`).

## 10. Idempotency-Key en las ventas importadas

**Hoy:** el TRD define `{ idempotency_key: 1 }` como índice único. Las ventas importadas por CSV
(RF-22) no tienen clave: con el índice único, la segunda venta importada choca con la primera.

**Propuesta:** índice único **parcial** (`idempotency_key: { $exists: true }`). Los pedidos web llevan
la clave; en las ventas importadas el campo no existe. Se usa `$exists` y no `$type: 'string'` porque
el planificador de MongoDB no aplica un filtro `$type` a una búsqueda por igualdad, y la consulta de
idempotencia terminaba en COLLSCAN. Por la misma razón el índice `paid_at` usa `$exists`.

## 11. Contenido de la landing y redes

**Hoy:** el TRD §3 define `site_content` con `bloque`, `cloudinary_public_id`, `texto_alternativo` y
`actualizado_por`, y `social_links` con `plataforma`, `url`, `visible` y `orden`.

**Propuesta:** lo que ya usa el frontend en `seed/site.json` y en el contrato de «Mi página»:

| Colección | Campos que se agregan |
|---|---|
| `site_content` | `titulo`, `subtitulo`, `texto`, `secciones` y `llamado` (bloque «Nosotros»); `items` para los bloques de lista `marcas`, `categorias_portada` y `colecciones_portada`. `texto_alternativo` sigue siendo obligatorio cuando el bloque tiene imagen (RF-26). |
| `social_links` | `usuario` y `lema`, que muestra la sección de redes del wireframe |
| `social_posts` | `titulo` (tarjetas de TikTok) |

## 12. Índices del catálogo

**Hoy:** el TRD §3 tiene índices por estilo, colección y tipo/talla ordenados por `fecha_publicacion`.
El catálogo sin filtros y el orden por precio (`precio_asc` y `precio_desc` del frontend) no tienen
índice, y `explain` mostraba SORT en memoria, que el TRD prohíbe.

**Propuesta:**

- Índices nuevos `catalog_newest` `{ estado_publicacion, estado_stock, fecha_publicacion: -1, sku }` y
  `catalog_price` `{ estado_publicacion, estado_stock, precio, sku }`.
- El SKU entra como desempate en todos los índices del catálogo, igual que en el mock del frontend.
  Sin desempate, dos prendas con la misma fecha o el mismo precio pueden repetirse o saltarse entre
  páginas de la paginación por cursor.
- `precio_desc` ordena por `{ precio: -1, sku: -1 }` para recorrer el mismo índice al revés. El mock
  usa `sku: 1` en ese caso; la diferencia solo cambia el orden entre prendas de igual precio.

## 13. Solo dev y staging en Atlas

**Hoy:** el TRD §8 y el PRD §6 listan tres bases: `vintagitozzz_dev`, `vintagitozzz_staging` y
`vintagitozzz_prod`.

**Decisión del responsable (23/11/2026):** el trabajo en la base se hace solo en dev y staging.
Producción no se crea y queda prohibida hasta que el responsable lo autorice de forma explícita,
igual que la rama `main`. Las dos bases viven en el cluster M0 que ya tenía la organización
(`Project 0`, cluster `vintagitoZZZ`, AWS `sa-east-1`). Cada base tiene su propio usuario con
`readWrite` únicamente sobre ella. Los scripts de `database/` rechazan cualquier base que no termine
en `_dev` o `_staging` ([`BASE_DE_DATOS.md`](BASE_DE_DATOS.md)).

**Propuesta al TRD §8:** el TRD supone que Atlas y Render comparten región. Render no tiene región en
Sudamérica, así que con el cluster en São Paulo cada consulta del Core API cruza regiones. Se
mantiene São Paulo por cercanía con Bolivia y porque el cluster ya existía; si la latencia del
catálogo supera el p95 de 120 ms (TRD §7), la alternativa es un M0 en `us-east-1` junto a Render.

## 14. Contrato del reporte de Finanzas (P-11, RF-20 y RF-21)

**Hoy:** el TRD no define de dónde salen los gastos ni qué devuelve el reporte que alimenta los
KPIs, el gráfico, la dona y la tabla de reportes del wireframe SUPER_ADMIN 05.

**Implementación vigente** (contrato en [`docs/api/openapi-panel-adicional.yaml`](api/openapi-panel-adicional.yaml)):

- `documents` suma `monto` y `categoria`: los gastos del reporte son los documentos con monto.
- Nuevo reporte `finanzas` con KPIs y su período anterior, serie semanal y gastos por categoría.
- `POST /api/admin/documentos` recibe el archivo en `archivo`; valida y persiste monto y categoría juntos, además de fecha.
- `GET /api/admin/reportes/finanzas` devuelve KPIs, comparación con el período anterior, serie semanal, categorías, detalle y resumen.
- CSV con BOM UTF-8 y separador «;»; los valores que pueden iniciar fórmulas se neutralizan.

**Estado en el Core API:** implementado. El middleware y el cliente usan el campo `archivo`; los gastos
se guardan en `BusinessDocument` y el reporte agrega pedidos pagados/entregados y documentos con monto.
El rango del reporte usa días inclusivos (`desde`/`hasta`) y el período anterior de igual duración.

**Por qué:** sin estos campos el wireframe de Finanzas no se puede llenar con datos del servidor.
La bandeja de pedidos, la ficha de cliente, la biblioteca de documentos y la importación de ventas
no están dibujadas en el wireframe, así que el panel no las construye (ver cambio 7).

**En la base de datos:** `BusinessDocument` acepta `monto` (mayor que 0, `null` si el documento no es
un gasto) y `categoria`, y la migración `20261123190000-indice-gastos-de-documentos` crea el índice
parcial `expenses_by_date` (`{ fecha_documento: 1 }` con `monto > 0`) para sumar los gastos de un
período sin recorrer la colección ([`BASE_DE_DATOS.md`](BASE_DE_DATOS.md)).

## 15. Carruseles sin botón de pausa

**Hoy:** el cambio 3 agregó un botón «Pausar»/«Reanudar» en los dos carruseles de la portada para cumplir
WCAG 2.2.2.

**Decisión del responsable (23/11/2026):** el wireframe Home no dibuja ese botón, así que se quita
(cambio 7). Los carruseles se detienen solos:

- **Favoritos:** con el puntero o el foco dentro; sigue al salir.
- **Marcas:** con el puntero encima. No se detiene con el teclado porque no tiene nada enfocable y
  agregarle un punto de tabulación sería otra pieza que el wireframe no dibuja.
- Con «reducir movimiento» del sistema ninguno de los dos se mueve.

Se borran `PlaybackToggle.jsx` y `/assets/icons/pause.svg`. Un test falla si vuelve a aparecer en la
portada un botón con nombre «Pausar» o «Reanudar».

## 16. Ícono del carrito sin número

**Hoy:** la barra superior mostraba sobre el ícono del carrito un círculo con la cantidad de prendas.

**Decisión del responsable (23/11/2026):** el wireframe solo dibuja el ícono, así que el número se
quita. La cantidad sigue en el nombre accesible del enlace («Carrito, 2 prendas») para el lector de
pantalla.

Reemplazado por el cambio 49: el número vuelve por pedido del usuario del 12/12/2026.

## 17. Favoritos cada 2,5 s con transición de cartas

**Hoy:** «Algunos de Nuestros Favoritos» avanzaba cada 4 s y las tarjetas se movían animando su
posición y su tamaño.

**Pedido del responsable (23/11/2026):** más rápido y con una transición más suave, como cartas.

- Avanza cada 2,5 s (`AUTOPLAY_INTERVAL_MS` de `useAutoplay`, el mismo de la cascada de colecciones).
- La prenda que sale se desliza y pasa detrás con un giro de 5° y escala 0,96; la que entra sube
  desde atrás a su lugar. Dura 600 ms (`FEATURED_TRANSITION_MS`) con la curva
  `cubic-bezier(0.22, 1, 0.36, 1)` (`FEATURED_EASING`).
- Cada carta se mueve con `transform` (o aparece con `opacity` si salta más de un lugar), también bajo
  lg. El recorte de la foto (`clip-path`) pasa al de su nueva caja con una transición CSS de la misma
  duración y curva.
- En reposo las cinco cajas, recortes, sombras y desenfoques son los del wireframe Home: el giro y la
  escala existen solo durante el cambio.
- Con «reducir movimiento» no avanza solo y el cambio de carta no se anima.
- Si un cambio llega a mitad de otro, la carta arranca desde donde se ve en ese momento (caja medida con
  `currentCSSZoom`, ya escalada), sin saltar al final de la animación anterior.
- La foto de la carta que entra o sale del centro es el mismo nodo en los dos lugares, así su recorte
  transiciona en vez de remontarse con el recorte final.
- Las cartas quedan en el DOM en el orden de las prendas y cada una se ubica por su lugar: si React
  moviera un nodo, el navegador cortaría la transición del recorte y la carta saltaría. Por eso el
  tabulador recorre las cartas en el orden de las prendas (desde la primera, sin importar cuál esté al
  centro) y no de izquierda a derecha.
- El puntero encima y el foco dentro pausan el avance cada uno por su lado: sacar el puntero no lo
  reanuda mientras el foco siga dentro, ni al revés.
- Al cambiar el tamaño de la ventana se vuelven a medir las cartas, así el cambio siguiente arranca
  desde donde se ven y no desde las cajas del ancho anterior.
- No agrega controles visibles.

## 18. Escala 0,67 desde lg

**Hoy:** a 1440 px cada pantalla medía exactamente lo mismo que su wireframe.

**Pedido del responsable (23/11/2026):** en un MacBook de unos 1470 px lógicos la página se ve con
demasiado zoom; primero se pidió 0,85 y luego el tamaño que muestra el navegador con el zoom al 67 %.

23/11/2026: escala 0,67 (equivalente al zoom de 67 % del navegador) pedida por el responsable; reemplaza la
0,85 del mismo día.

- Desde lg (1024 px) todo se dibuja al 67 % con `zoom` sobre `html`. El valor vive en un solo token,
  `--design-scale` de `theme.css`.
- Decisión: debajo de lg la escala queda en 1, por los objetivos táctiles de 44 px.
- `100dvh` se achica junto con la página, así que el alto de la ventana se toma de
  `--viewport-height` (`100dvh` dividido por la escala). Ningún componente usa `dvh` ni `vh` directo.
- El lienzo mide el ancho real / 0,67 (2194 px en una ventana de 1470).
- 23/11/2026, pedido del responsable: la página ocupa todo el ancho, sin una caja de 1440 px
  centrada. Cada pieza conserva su tamaño del SVG y lleva su centro a la misma fracción del ancho
  que en el wireframe (`wf-cx-N`: centro en N/1440 del ancho). Los grupos que se tapan se mueven
  juntos y las filas de tarjetas reparten el hueco entre ellas (`justify-between`).
- En CARRITO la tarjeta «Producto», el ticket, «MI CARRITO», su subtítulo y el título de las
  recomendadas van cada uno a su centro del SVG; la fila de recomendadas es una fila de tarjetas fijas.
- Las grillas de prendas de CATÁLOGO y de las colecciones comparten un marco (`CARD_FRAME`) que va
  del centro de la primera columna (217,5) al de la última (1232,5). La tarjeta mide 263 × 287 en
  CATÁLOGO y 259 × 287 en las colecciones: el SVG dibuja 261 y 257 con un trazo de 2 px centrado, y
  el borde de CSS va por dentro.
- El corte `xl` coincide con lg, porque las media queries leen el ancho real de la ventana y 1280 px
  de lienzo por 0,67 caen bajo 1024 px. El corte `wireframe` ya no se usa y se quitó.
- La tolerancia de las medidas es ±1 px contra el SVG × 0,67 ([`DISENO.md`](DISENO.md)).
- El navegador redondea los bordes escalados a píxeles enteros. Por eso lo que queda bajo varios
  bordes se corre hasta 1,5 px reales; el detalle está en `DISENO.md`.

**Diferencias que quedan con el wireframe** (medidas a 1440 × 900 y 1920 × 1080; vienen del propio
SVG, no del código):

- Las columnas de prendas del SVG están separadas 337, 339 y 339 px; el marco reparte la diferencia
  y ninguna tarjeta se corre más de 1 px, pero lo que va dentro de la tarjeta suma ese píxel.
- En CATÁLOGO el chip «Vintage» está 2 px más abajo que los otros (y = 875 frente a 873).
- En «Colección Deportivos» las filas de y = 1180 están corridas 5 px respecto de las demás.
- Las columnas del pie de «Nosotros» no coinciden con las del pie de Home.
- En Home el pie difiere ±1,7 px entre bloques, los usuarios de redes están separados 2,7 px de más y
  hay textos con erratas («Acerca de vintagitozz», «Contactanos») que el sitio no copia.
- Los textos de las prendas, precios, estados y usuarios de redes del SVG son de ejemplo; el sitio
  muestra los de los datos, así que su ancho no coincide.
- Colección Old Money y Colección Streetwear dibujan el logotipo en x = 39,3 y el buscador de 703,9 px
  en x = 476,4; las otras siete pantallas públicas, en x = 49 y x = 483 con 699 px. La barra es una
  sola y sigue a esas siete: en las dos colecciones el logotipo queda 9,6 px a la derecha (12,8 a 1920)
  y el buscador se corre 5,8 px y mide 3,3 px menos (7,2 a 1920).
- En CARRITO las recomendadas están separadas 78, 80 y 80 px; la fila reparte el hueco por igual y la
  segunda tarjeta queda 1,3 px a la derecha a 1440 (1,8 a 1920).

## 19. Desplegable de «Colecciones»

**Hoy:** dentro de una colección «Colecciones» va subrayado con un triángulo que no hace nada.

**Pedido del responsable (23/11/2026):** el desplegable se construye tal como lo dibuja el wireframe
«Colección Old Money».

- El triángulo es un botón («Ver colecciones»): cerrado apunta hacia abajo y abierto, hacia arriba.
- La caja mide 223 × 248 px, cuelga del borde inferior del menú y tapa ese borde entre sus lados.
  Cada fila mide 62 px y lleva el nombre en DM Sans de 31 px, centrado.
- La fila bajo el puntero o con el foco va en negro con letra blanca, como la fila «Vintage» del
  wireframe.
- Las colecciones son las de «Nuestras Colecciones» de la portada (`colecciones_portada` visibles, en
  su orden), así que el desplegable cambia cuando el equipo cambia esa sección.
- Se cierra al elegir una colección, al tocar o enfocar fuera de él, con Escape (el foco vuelve al
  triángulo) y con cada navegación, también con atrás y adelante: al volver a una colección aparece
  cerrado.
- Bajo lg (de 320 a 1023 px) la caja se centra en el menú, que ocupa todo el ancho, y cuelga de su
  borde inferior; así no se sale de la pantalla ni crea desplazamiento horizontal. Desde lg queda en
  la posición del wireframe.
- Fuera de una colección no hay triángulo ni desplegable, como en los wireframes Home, Catálogo y
  Nosotros.
- Sin colecciones que listar (mientras carga el contenido del sitio, si su carga falla o si la portada
  no tiene colecciones) tampoco se dibuja el triángulo: el wireframe no tiene un panel vacío.

**Diferencias que quedan con el wireframe:** el wireframe ordena Deportivos, Streetwear, Old Money y
Vintage, un orden que no coincide con el de los datos; la página sigue el orden de
`colecciones_portada` para no fijar nombres en el código. El texto «Colecciones» del wireframe se
corre 4 px a la izquierda al abrirse; acá no se mueve.

## 20. Inicio con 3 indicadores (23/11/2026)

**Regla vigente para RF-27:** tres KPI visibles y devueltos por `GET /api/admin/dashboard`:
ventas totales, promedio por período semanal y mejor período con su parte del total.

El wireframe SUPER ADMIN 01 · Inicio dibuja estos tres indicadores en una franja. Ninguno muestra
variación frente al período anterior. El promedio incluye el número de períodos utilizados; cuando el
rango no completa una semana, esa última fracción cuenta como un período.

La definición previa de seis KPI, sus variaciones y la comparación con Finanzas queda supersedida por
esta resolución. Finanzas conserva su propio contrato de cuatro KPI y período anterior (cambio 14).

El selector de período usa texto de 12 px con 13 px de margen interior para que «Últimos 30 días» entre
completo en la caja de 116 × 40 del wireframe.

## 21. Dona de inventario sin «Reservadas» (23/11/2026)

**Hoy:** la dona del Inicio tenía tres segmentos (Disponibles, Reservadas, Agotados) y los porcentajes
a mitad de cada arco.

**Cambio:** el wireframe 01 dibuja dos segmentos, Disponibles en negro y Agotados en `#b8b8b8`, y cada
porcentaje en una posición fija sobre la caja de 200 px de la dona. Una prenda reservada sigue en stock
hasta que la reserva vence o se confirma la venta (PRD, reserva de 30 minutos), así que cuenta como
disponible. La dona de Inventario (P-10) todavía muestra «Reservadas» cuando hay reservas; queda anotada
en el reporte de fidelidad del panel.

## 22. Huella en el gráfico de ventas (23/11/2026)

**Cambio:** el wireframe 01 marca cada semana del gráfico «Actividad de la tienda» con la huella del
asset `MASCOTA/PATA.png` (32 px, girada 25°) y usa la misma huella en la leyenda «Ventas». Antes eran
círculos negros. El subtítulo agrega «· En bolivianos (Bs)», como el wireframe; el nombre y el símbolo
de la moneda salen de `VITE_CURRENCY_CODE` y `VITE_LOCALE` (`currencyPluralName` y `currencySymbol`
en `frontend/src/lib/money.js`).

## 23. Vista en vivo a escala (23/11/2026)

**Cambio:** en P-09 y P-13 el recuadro «Vista en vivo» muestra la tienda de escritorio (1440 px)
reducida al ancho del recuadro cuando el recuadro mide 768 px o más; si es más angosto, la tienda se
ve a su ancho natural.
La cabecera («Vista en vivo», «Actualizar» y «Abrir») es un solo componente para las dos pantallas,
con las medidas del wireframe: 64 px de alto con el borde, fondo `#f7f7fa`, íconos de 17,5 px.

## 24. Íconos de los accesos rápidos (23/11/2026)

**Cambio:** «Editar mi página», «Añadir producto», «Consultar finanzas» y «Gestionar redes» usan los
trazados del wireframe 01, con su caja y el grosor de trazo que dibuja (`layout-action`, `plus-action`,
`bar-chart-action`, `share-action` en `frontend/public/assets/icons/`). Los íconos del menú lateral no
cambian. Los cuatro accesos van en una fila desde lg (1024 px de ventana, donde `xl` coincide con lg), en
dos columnas desde sm (640 px) y en una sola columna por debajo; dentro de la columna de 1103 px de Inicio miden lo mismo con cualquier ancho
de ventana. Cada botón deja 16 px de margen interior a la derecha, de modo que el texto nunca toca el borde; a 1440 px las posiciones no cambian. Se borra `plus.svg`, que quedó sin uso.

## 25. Medidas de acceso y de la barra lateral (23/11/2026)

**Cambio:** las cuatro pantallas de acceso (inicio de sesión, olvidaste tu contraseña, código y nueva
contraseña) toman del SVG el margen del título, su peso (700 en recuperación y código, 600 en nueva
contraseña), el tamaño del texto de los botones y la posición de la tarjeta. «Cerrar sesión» queda a la
sangría de las etiquetas del menú (x 58) y 7 px más abajo. Las medidas están en
[`DISENO.md`](DISENO.md#medidas).

## 29. Fidelidad estricta del panel (23/11/2026)

**Cambio:** el panel se volvió a medir contra el SVG de cada pantalla y sus modales con tolerancia de
±1 px. Desde lg el contenido de cada sección es una columna con el ancho de su SVG y el centro en la
misma fracción del lienzo que en el wireframe (`wf-column-*`), en vez de estirarse con la ventana; a
1440 y 1920 px los contenedores quedan dentro de ±1 px y a 1024 px no hay scroll horizontal. Los
desvíos que no se ajustan sin inventar layout están en [`DISENO.md`](DISENO.md#panel-super-admin).
Los siete modales del panel llevan su centro a la misma fracción del ancho de la ventana que en su SVG
(`wf-dialog-cx-*`), con el corrimiento medido sobre el ancho de la ventana y no en px fijos; a 1440 y
1920 px quedan dentro de ±0,1 px en x, ancho y alto, y a 1024 y 390 px no hay scroll horizontal. Los
textos de carga y de error de Mi página van dentro de la columna. Se corrigieron la leyenda y los íconos
del resumen de inventario (nuevo `coins-summary.svg`), las
filas, la leyenda y la alcancía de Finanzas, el margen del contenido del panel, los radios de Mi página
(6 px en vez de 8), las tarjetas de destacados y colecciones, el selector de productos, el modal
«Elegir colección», «+ Añadir marca», el botón de guardar y el diálogo «¿Eliminar producto?» (título de
36 px y texto de los botones 1,5 px más arriba). En una segunda pasada se bajaron 2 px el contenido de
la vista en vivo de Redes sociales (con el título de Instagram y los textos de las publicaciones de
TikTok reajustados dentro de la tarjeta) y 1 px los íconos «Actualizar» y «Abrir» de la cabecera
«Vista en vivo». En una tercera pasada, el subtítulo del modal de colección pasó a 22 px en negrita,
la etiqueta «Nombre de visualización» a 22,5 px alineada al selector, y «Subir imágenes» del modal
«Añadir producto» bajó 2 px. Las medidas y las diferencias del propio wireframe están en
[`DISENO.md`](DISENO.md#medidas).

**No se tocan:** los colores de texto (gris del wireframe frente a contraste AA), el paso de 18 px del
paginador del selector de productos (queda bajo el mínimo de 24 px de WCAG 2.5.8), los puntos 26 a 28 y
la posición del modal «Añadir producto» abierto desde Inicio: el wireframe lo dibuja 38 px más abajo
porque lo centra en el lienzo de 1644 px, mientras que el modal es fijo y queda en el mismo lugar de la
ventana desde Inicio y desde Inventario. Tampoco se iguala «Cerrar sesión» pantalla por pantalla: los
wireframes lo dibujan a distancias distintas del borde inferior y el panel usa la de la mayoría.

## 26 a 28. Pendientes de decisión del responsable

- **26. Perfil:** el menú del perfil del wireframe «01 · Inicio _ soyadmin» no dibuja «Guardar» ni
  «Contraseña actual». El contrato `PATCH /api/auth/perfil` pide la contraseña actual para cambiar el
  correo o la contraseña, y sin botón el formulario no se puede enviar con el mouse. Se dejan como están.
- **27. Colección de la prenda:** «Añadir_editar producto» dibuja «Categoría» en ese lugar y «Elegir
  colección de la prenda» dibuja un desplegable «Colección» con casillas. Se deja el desplegable actual.
- **28. Ortografía:** el wireframe escribe «codigo», «Recuerdame» y «Olvidaste tu contraseña?». La
  pantalla mantiene «código», «Recuérdame» y «¿Olvidaste tu contraseña?». El mismo criterio vale para
  la 404 (cambio 41): el wireframe escribe «pagina», «intentelo» y «mas», y la pantalla, «página»,
  «inténtelo» y «más». Si se decide la ortografía del wireframe, cambian las dos pantallas.

## 30. Aviso de cookies del wireframe «cookies» (23/11/2026)

**Hoy:** el cambio 7 quitó el aviso de cookies y GA4 porque ningún wireframe los dibujaba.

**Cambio (pedido del responsable, 23/11/2026):** el equipo UI entregó `Alta Fidelidad/cookies.svg` y el
aviso vuelve tal como lo dibuja. Revierte la fila «Aviso de cookies» del cambio 7.

- Aparece en la primera visita en todas las páginas públicas, incluida la 404. «Aceptar» y «Rechazar»
  guardan la decisión en `localStorage` (`vtz-cookies-aceptadas`); si el navegador no deja guardar, el
  aviso se cierra igual y vuelve en la próxima visita.
- GA4 (`gtag.js`) se carga solo después de «Aceptar» y solo si el entorno define
  `VITE_GA4_MEASUREMENT_ID`. Sin la variable, o tras «Rechazar», no se carga ningún script de terceros
  y los eventos propios siguen como en el cambio 7.
- Dentro de la «Vista en vivo» del panel (iframe) el aviso no se monta ni arranca GA4, para no tapar la
  vista previa ni contar visitas del administrador.

**Decisiones sobre lo que el SVG no resuelve:**

- **Posición:** el wireframe dibuja la tarjeta sin la página. Va fija al pie, centrada, sin fondo
  oscurecido ni sombra, y no bloquea la página. Mientras está abierta, el documento reserva su alto al
  pie para que el control con foco no quede tapado (WCAG 2.4.11).
- **Botones:** el SVG dibuja rectángulos de 227 × 51 y 226 × 51 con trazo de 2 px. Se toma la caja
  visible con el trazo: 229 × 53 y 228 × 53, radio 22.
- **Componente:** no usa `Modal`, que trae borde, fondo oscurecido y foco atrapado que el wireframe no
  dibuja; los botones son `Button`.
- **Ancho completo:** con la regla de #25 cada pieza lleva su centro a su fracción del ancho. El SVG dibuja
  el aviso sin la página, así que su centro va a la mitad (720/1440) y el aviso conserva sus 1042 px del
  lienzo, sin regla propia de escala.
- **Capas:** el aviso va en `z-30`, sobre la página (hasta `z-20`) y debajo del desplegable «Colecciones»
  (`z-40`) y de la ficha (`Modal`, `z-50`), que el visitante abre a propósito. Con `z-50` el aviso tapaba
  la lista del desplegable a 360 × 640.

**Medidas** (Chromium headless con escala 0,67, en `/`, `/catalogo`, `/colecciones/old-money` y la 404;
iguales en las cuatro, tolerancia ±1 px):

| Pieza | SVG × 0,67 | 1440 × 900 | 1920 × 1080 |
|---|---|---|---|
| Aviso | 698,14 × 466,32, centro en la mitad, pie de la ventana | 698,13 × 466,25, centro 720, pie 900 | 698,13 × 466,25, centro 960, pie 1080 |
| Tarjeta | 698,14 × 345,05 a 121,27 del borde superior | 698,13 × 344,97 a 121,28 | igual |
| Gato | 160,80, a 24,79 del borde izquierdo de la tarjeta | 160,80 a 24,78 | igual |
| «Aceptar» | 153,43 × 35,51 en (139,36; 272,69) de la tarjeta | 153,42 × 35,50 en (139,34; 272,63) | igual |
| «Rechazar» | 152,76 × 35,51 en (404,68; 272,69) | 152,75 × 35,50 en (404,64; 272,63) | igual |
| Tinta del texto (título, 6 líneas, botones) | render del SVG a 0,67 | diferencia de 0 a 1 px por caja | igual |

Sin desplazamiento horizontal a 360, 390, 1024, 1440 y 1920. Con el teclado el foco pasa por «Saltar al
contenido», «Aceptar» y «Rechazar» antes del menú, con el anillo de 3 px visible y sin quedar tapado.

## 31. Panel a pantalla completa y modales anclados a su wireframe (24/11/2026)

**Hoy:** el cambio 29 dejó cada sección del panel como una columna con el ancho de su SVG, centrada en la
misma fracción del lienzo (`wf-column-*`), y cada modal con su centro en la fracción del ancho de la
ventana que dibuja su SVG (`wf-dialog-cx-*`). En pantallas anchas quedaban franjas vacías a los lados.

**Pedido del responsable (24/11/2026):** «toma en cuenta igualmente para el superadmin, que abarque toda
la pantalla pero tiene que tener la misma jerarquia que los wireframes, soluciona todo» y «evita centrar
los modales, espacios libres. tiene que reaplicar a la perfeccion los wireframes». Ante la pregunta de
cómo repartir el ancho extra eligió «Columnas fluidas». Reemplaza las columnas y el centrado de modales
del cambio 29; el resto de ese cambio sigue vigente.

**Cambio:**

- Desde lg cada sección ocupa todo el ancho a la derecha del menú de 224 px, con los márgenes laterales
  de su SVG × 0,67 (59 y 54 px en Inicio, 36 y 28 px en Chat IA, 32 px en las demás).
- El orden y las proporciones son los del SVG: las columnas se reparten en fracciones de sus anchos
  dibujados (`729fr 310fr` en Inicio, `319fr 833fr` en Chat IA, `744fr 376fr` en Finanzas) y las
  tablas, las burbujas del chat, el resumen de Inventario y la vista en vivo de Redes sociales usan sus
  anchos como fracción del ancho interior del wireframe.
- Las tarjetas de destacados, colecciones y marcas de Mi página llenan seis columnas con los 26 px del
  SVG entre sí y la proporción de cada tarjeta.
- Cada modal del panel se ancla a los bordes izquierdo, derecho y superior de su rect en el SVG de
  1440 px, × 0,67, y se estira con la ventana; no se centra. Las medidas están en
  [`DISENO.md`](DISENO.md#panel-super-admin). Su alto es el del SVG: las fotos del formulario de prenda y
  del modal de colección conservan su alto dibujado al ensancharse. Si la ventana es más baja que el
  dibujo, el modal sube hasta entrar completo con 24 px de aire.
- Por debajo de lg no cambia nada.

**Medidas** (Chromium, alto 900, escala 0,67; en px de la ventana):

| Pieza | Esperado (SVG × 0,67) | 1024 a 1920 px |
|---|---|---|
| «Añadir producto» desde Inicio | izq. 259,3, der. 136,7, arriba 290,8, alto 522,6 | 259,3, 136,7, 290,8, 522,5 |
| Formulario de prenda | 264,0, 132,0, 140,0, 522,6 | 264,0, 132,0, 140,0, 522,6 |
| «Añadir colección» | 239,9, 106,5, 239,2, 272,0 | 239,9, 106,5, 239,2, 271,9 |
| «¿Eliminar producto?» | 392,6, 243,2, 299,5, 165,5 | 392,6, 243,2, 299,5, 165,4 |
| Productos destacados | 209,0, 75,7, 205,0, 295,5 | 209,0, 75,7, 205,0, 295,9 |
| Colección de Mi página | 245,9, 100,5, 224,5, 272,0 | 245,9, 100,5, 224,4, 272,1 |

Las secciones van del borde del menú (150 px) al borde de la ventana en todos los anchos desde 1024, con
anchos de 874, 1130, 1290, 1320 y 1770 px a 1024, 1280, 1440, 1470 y 1920. Sin scroll horizontal a 390,
1024, 1280, 1440, 1470 y 1920. La ventana de salir sin guardar de Mi página queda cubierta por su test
unitario, no por la medición en el navegador.

**Consecuencias que se aceptan:** en ventanas anchas los modales cortos, como «¿Eliminar producto?», se
ven más anchos que en el SVG y sus botones quedan más separados, porque los bordes izquierdo y derecho
siguen al dibujo. La utilidad `wf-column-*` de `theme.css` quedó sin uso y se retiró. `wf-dialog-cx-*` y
el valor por defecto `lg:wf-dialog-cx-723.5` de `Modal` quedaron para la ventana emergente de la tienda y se
retiraron en el cambio 32.

## 32. Columnas fluidas en las páginas públicas (24/11/2026)

**Hoy:** desde lg cada tarjeta conserva su ancho del SVG y lleva su centro a su fracción del lienzo con
`wf-cx`. En pantallas anchas las tarjetas quedan del mismo tamaño y aparecen franjas libres entre ellas.
La ficha de prenda es una caja de 1076 px centrada.

**Cambio (pedido del responsable, 24/11/2026):** «los componente ui, como lo es los cuadros de prendas, no
tienen que tener tanto espacio, sigue al pie de la letra los wireframes manten los espacios asignados pero
adaptalos para nuestra tamanño» y «evita centrar los modales, espacios libres. tiene que reaplicar a la
perfeccion los wireframes».

- **Rejillas:** cada rejilla toma del SVG su número de columnas, sus márgenes izquierdo y derecho y su hueco,
  en px de maquetación. Las columnas reparten el resto del ancho, así que las tarjetas crecen con la ventana
  y conservan la proporción de la foto. Aplica a catálogo, colección, carrito, recomendados y, en la
  portada, a categorías, colecciones y redes.
- **Favoritos:** el carril crece con la ventana. La pista se escala (`--carousel-scale`) para que la carta
  central y sus vecinas crezcan juntas, y los huecos y el margen superior se dividen por la escala para que
  midan lo mismo que en el SVG.
- **Acerca de:** las fotos y la tarjeta del llamado se estiran entre los márgenes del SVG. El encabezado
  (texto y logo) queda anclado a sus márgenes izquierdo y derecho.
- **Ficha de prenda:** la ventana guarda los 184 px a la izquierda y los 177 px a la derecha del SVG y ocupa
  el resto del ancho, con márgenes simples en el marco por defecto de `Modal`. Arriba queda en los 104 px que
  dejan ver la huella, en lugar de bajar al centro en ventanas altas. La foto y los datos reparten el ancho
  496 : 421; la foto principal, las miniaturas y la columna de datos guardan su alto del SVG (647, 141 y
  760 px), así la tarjeta mide sus 992 px y no baja de la pantalla al ensancharse. `wf-dialog-cx-*` quedó
  sin uso y se retiró de `theme.css`; las ventanas del panel se anclan con `WIREFRAME_DIALOG_FRAME`
  (cambio 31).
- **Aviso de cookies:** no cambia. Su SVG es una tarjeta suelta de 1042 × 696, así que sigue centrada y fija
  abajo, y la franja que reserva bajo el pie de página mientras está abierto desaparece al aceptarlo
  (cambio 30).
- **Buscador del menú:** pasa a izquierda y ancho proporcionales (`wf-x`, `wf-w`), igual que el logo, el
  menú y el carrito, para que no choque con ellos al crecer la barra.
- **Fuera del cambio:** títulos, botones y mascotas conservan su tamaño y su centro con `wf-cx`. La 404 no
  cambia. Los carruseles siguen sin botones de pausa.

**Medidas** (Chromium headless, escala 0,67, px de maquetación, a 1024, 1280, 1440, 1470 y 1920; ±1 px):

| Rejilla | Columnas | Margen izq. | Margen der. | Hueco |
|---|---|---|---|---|
| Catálogo | 4 | 86 | 76 | 76 |
| Colección | 4 | 88 | 78 | 79 |
| Portada: categorías | 4 | 99 | 98 | 59,5 |
| Portada: favoritos | 5 cartas | carril | carril | 45 · 45 · 37 · 45 |
| Portada: colecciones | 3 (367 : 569 : 367) | 29,6 | 39,4 | 34 |
| Portada: redes | 2 (644 : 652) | 64 | 39 | 41 |
| Carrito: piezas y ticket | 2 (727 : 537) | 64 | 71 | 41 |
| Carrito: recomendados | 4 | 90 | 76 | 79 |
| Acerca de: fotos | 3, la del centro encima | 229 | 232 | — |
| Acerca de: llamado | 1 | 262 | 273 | — |
| Ficha de prenda | 2 (496 : 421) | 184 | 177 | arriba 104; foto 647 de alto, miniaturas 141 |

Sin desplazamiento horizontal a 390, 1024, 1280, 1440, 1470 y 1920. Con los datos de prueba los
recomendados del carrito muestran tres prendas: quedan pocas destacadas disponibles después de excluir las
que ya están en el carrito, y la cuarta columna queda vacía.

## 33. KPI del panel idénticos a sus wireframes (24/11/2026)

**Hoy:** los KPI de Finanzas dibujaban sus íconos con trazados propios en el JSX (`STROKE_ICONS`), el
ícono del valor del inventario era una copia del trazo del wireframe y no el asset `coins.svg`, y la
tipografía, los interlineados y los divisores de los KPI de Inicio, Inventario y Finanzas se desviaban
del SVG.

**Pedido del responsable (24/11/2026):** «igualmente los kpis, tienen que mantener el estilo dado por los
wireframes. busca en todos los assets para reaplicalos» y «tiene que ser un clon identico a los
wireframes. pero con las reglas establecidas». Se mantiene la decisión «Columnas fluidas» del cambio 31.

**Cambio:**

- Todos los íconos de los KPI salen de `Assets/ICONOS` y se pintan con `<Icon>`; no queda ningún trazado
  en el JSX. `trending-up-kpi`, `trending-down-kpi` y `bag-kpi` son los assets con el grosor de trazo que
  dibuja el wireframe en su caja (3,5, 3,5 y 3,2 px); `coins-summary` es ahora `coins.svg` con su trazo de
  7 px en 81×86. Un test compara la geometría de cada variante con la de su asset y el grosor resultante
  con el del wireframe.
- Inicio: divisores negros de 1 px y 111 px de alto, interlineados y separaciones del SVG, y el texto
  central corrido 9,3 px a la izquierda del eje de su columna, como en el dibujo.
- Finanzas e Inventario: tamaños de letra, interlineados y separaciones del SVG en los KPI, el bloque
  del valor del inventario y los totales.
- Se conservan las reglas de contraste AA: las etiquetas y notas que el wireframe pinta en gris
  `#777482` sobre el fondo del panel usan `text-strong` (o `text-strong/70` en las notas de Inicio),
  porque el gris da 4,27:1 sobre ese fondo. Sobre la tarjeta blanca se usa el gris del wireframe.

**Medidas** (Chromium, 1440×900, escala 0,67; en px de la ventana, contra SVG × 0,67):

| Pieza | Esperado | Medido |
|---|---|---|
| Inicio: alto de cada KPI | 74,37 | 74,36 |
| Inicio: líneas base de etiqueta, valor y nota | 16,2, 43,55, 64,99 | 15,7, 43,45, 64,61 |
| Finanzas: alto de cada KPI | 54,94 | 54,94 |
| Finanzas: líneas base | 10,72, 30,82, 44,22 | 10,67, 30,72, 44,16 |
| Finanzas: flecha de ingresos | 32,5×21,78, arriba 14,9 | 32,48×21,77, 14,91 |
| Inventario: tarjeta del valor | alto 88,44, monedas 54,27×57,61 | 88,44, 54,27×57,61 |
| Inventario: líneas base de la tarjeta | 25,46, 71,89 | 25,41, 71,84 |
| Inventario: líneas base de los totales | 13,4, 54,27 | 13,34, 54,23 |

Sin scroll horizontal a 390, 1024, 1280, 1440, 1470 y 1920 px. Por debajo de lg los KPI conservan su
disposición apilada.

**Consecuencias que se aceptan:** los textos que el wireframe pinta en gris sobre el fondo del panel se
ven más oscuros que en el SVG, por la regla AA. Las posiciones horizontales crecen con el ancho del panel
porque las columnas son fluidas (cambio 31).

## 34. «Categorías» con la caja de despliegue de los wireframes (24/11/2026)

**Hoy:** «Categorías» del catálogo es un `<select>` nativo transparente sobre la caja de 300 × 40 del
wireframe CATÁLOGO. Al abrirlo aparece la lista del sistema operativo, que ningún wireframe dibuja.

**Pedido del responsable (24/11/2026):** «en categoria utiliza la caja de despligue dada por los
wireframes, no el natural del sistema, fixea eso siguendo todas las reglas establecidas».

**Cambio:**

- Ningún wireframe dibuja la lista de Categorías abierta. Se usa la única caja de despliegue pública que
  sí dibujan, la de «Colecciones» del wireframe Colección Old Money (cambio 19): fondo blanco, borde de
  4 px sin borde superior, filas de 62 px con el nombre en DM Sans de 31 px centrado y la fila activa
  en negro con letra blanca. El desplegable negro del panel (P-10) no se usa porque es una pieza del panel.
- La caja cerrada no cambia: 300 × 40, borde de 2 px y el triángulo de 28,58 × 15,75, que gira al abrir
  como el de Colecciones. La lista cuelga del borde inferior de la caja y toma su ancho (300 px desde
  `sm`, todo el ancho debajo); es la única medida que no sale del dibujo.
- Las opciones son «Categorías» (quita el filtro) y los tipos de prenda del API, en su orden; elegir una
  cambia `?tipo=` en la URL como antes.
- Teclado según el patrón de combobox de solo selección de WAI-ARIA: las flechas abren la lista y
  mueven la opción activa, Inicio y Fin van a la primera y a la última, Enter o Espacio eligen, Tab elige
  y sigue al siguiente control, Escape cierra sin cambiar. También se cierra al tocar o enfocar fuera.
- El cierre al tocar fuera y con Escape (`useDismiss`) y las clases de la caja y de sus filas
  (`components/ui/dropdown.js`) son ahora piezas compartidas por el menú y el catálogo.

**Medidas** (Chromium; desde lg, en px de la ventana contra SVG × 0,67):

| Pieza | Esperado | Medido a 1024, 1102×587, 1440 y 1920 |
|---|---|---|
| Caja cerrada | 201 × 26,8 en `x = 58,96` | 201 × 26,8 en `x = 58,95` |
| Texto «Categorías» dentro de la caja | 6 px desde la izquierda, de 7 a 18 px desde arriba (render del SVG) | 6 px, de 7 a 18 px |
| Lista abierta | ancho de la caja (201), arriba en el borde inferior (612,33 a 1440) | 201,67 en `x = 58,63`, arriba en 612,66 |
| Alto de fila | 41,54 (62 × 0,67) | 41,53 |

A 390 px la caja y la lista miden 358 px (todo el ancho menos los márgenes) y cada fila 62 px. Sin
desplazamiento horizontal a 390, 1024, 1102×587, 1440 y 1920. Contraste de las filas 21:1 (negro sobre
blanco y blanco sobre negro).

**Consecuencias que se aceptan:** con muchas categorías la lista pasa del borde inferior de la ventana y
se ve desplazando la página; el wireframe no dibuja un alto máximo ni desplazamiento interno.
## 35. Animaciones suaves (24/11/2026)

**Hoy:** todo cambio de estado era un corte. El aviso de navegación, la ficha de prenda, los modales del
panel, el menú de perfil y los desplegables aparecían y desaparecían en un cuadro; las páginas y las
secciones del panel se reemplazaban de golpe; las fotos diferidas se pintaban a trozos, y enlaces y
botones cambiaban de color sin transición. Solo el carrusel de favoritas, la franja de marcas y el zoom
de las tarjetas de la portada tenían movimiento.

**Pedido del responsable (24/11/2026):** «agrega soft animations, para evitar esos cortes.» Se mantiene
la regla de UI literal: el estado final de cada pantalla es el del wireframe.

**Cambio** (detalle en `docs/DISENO.md`, sección «Movimiento»):

- Una sola duración (200 ms) y curva (ease-out) en `theme.css`. Ningún componente fija la suya, salvo el
  carrusel de favoritas, que no se tocó.
- Ventanas y desplegables entran y salen con un fundido común (`usePresence` + `PRESENCE_FADE_CLASS`).
  Al cerrar quedan inertes hasta terminar el fundido; el foco vuelve al disparador al instante. Las
  ventanas del panel que se montaban con `{item && <Ventana />}` (editar y eliminar prenda, agregar
  prenda, colección nueva, tarjeta de colección, elegir destacada, salir sin guardar) se cortaban al
  cerrar; ahora van dentro de `<Presence>` y se desvanecen igual que las demás.
- Páginas y secciones del panel entran con un fundido de opacidad. Las fotos diferidas aparecen con un
  fundido al cargar; la del primer pantallazo, sin fundido (LCP).
- Solo se animan opacidad y desplazamiento: no hay saltos de maquetación. Con
  `prefers-reduced-motion: reduce` no hay movimiento.
- No se agregaron elementos, textos, botones ni dependencias.

**Medido** con Playwright en Chromium a 1470 × 783 y 390 × 844, rama contra `dev` (`2aa1fe1`): la caja
final de la ficha de prenda, editar y eliminar prenda, la tarjeta de colección y el menú de perfil queda en
la misma posición y tamaño (diferencia 0 px), y el CLS es 0 al abrir y cerrar cada una y al responder el
aviso de navegación.

## Fuentes consultadas (22/11/2026)

- [phone.email: Free OTP API](https://www.phone.email/blog/free-sms-otp-verification-api) y [precios](https://www.phone.email/pricing)
- [Firebase: límites de Authentication](https://firebase.google.com/docs/auth/limits)
- [Message Central: precios de verificación por SMS](https://www.messagecentral.com/es-es/product/verify-now/pricing), [D7 Networks: Bolivia](https://d7networks.com/sms/bolivia/), [Prelude: Bolivia](https://prelude.so/countries/bo)
- [Meta: precios de la plataforma de WhatsApp Business](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [Telegram Gateway](https://core.telegram.org/gateway)
- [Brevo: API de correo](https://www.brevo.com/features/email-api/) y [servidor SMTP gratuito](https://www.brevo.com/free-smtp-server)

## 36. Barra de desplazamiento del wireframe en la vista en vivo (24/11/2026)

**Hoy:** la vista en vivo del panel (iframe de la portada, cambio 23) muestra la barra nativa del
navegador dentro del iframe, escalada con la tienda y con el aspecto de cada sistema. El wireframe
01 · Inicio dibuja otra: una franja a la derecha de la tienda, al tamaño del panel, con flechas y pulgar
grises y sin carril.

**Pedido del responsable (24/11/2026):** «en vista en vivo del superadmin,tienes que usar la barra de
deslizamiento que nos da los wirefames».

**Cambio:**

- `PreviewScrollbar` dibuja la barra del wireframe fuera del iframe, a la derecha de la tienda, y mueve el
  documento de la tienda (mismo origen) con la rueda, arrastrando el pulgar, con un clic en el carril
  (una página), con las flechas (40 px, el paso de la flecha nativa) y con el teclado (flechas, Re Pág,
  Av Pág, Inicio y Fin). Sigue el desplazamiento propio de la tienda y su crecimiento al cargar imágenes.
  Tiene `role="scrollbar"` con `aria-controls` apuntando al iframe y su valor en porcentaje.
- La tienda marca `html[data-live-preview]` solo cuando se abre dentro de la vista en vivo
  (`isLivePreview`) y `theme.css` oculta su barra nativa solo en ese caso. Abierta directamente conserva
  la barra del navegador.
- No alcanzaba con CSS: Firefox no dibuja flechas con `scrollbar-color` y la barra del iframe se escala
  con la tienda, mientras que el wireframe la dibuja al tamaño del panel.

**Medidas** (Chromium; en px de la ventana, contra SVG × 0,67 desde lg):

| Pieza | Esperado | Medido a 1024, 1102×587, 1440 y 1920 |
|---|---|---|
| Ancho de la franja | 12,06 | 12,05 |
| Flecha superior: distancia al borde | 2,68 | 2,67 |
| Flechas | 5,80 × 5,025 | 5,8 × 5,02 |
| Pulgar: ancho y libres a cada lado | 6,7 y 2,68 | 6,69, 2,67 y 2,69 |
| Pulgar: inicio bajo el borde superior | 10,72 | 10,72 |
| Pulgar: fin del recorrido sobre la flecha inferior | 3,02 | 3,00 |
| Flecha inferior: distancia al borde inferior | 4,02 | 4,03 |

A 390 px, sin escala, las medidas son las del SVG (18, 4, 8,66 × 7,5, 10, 16, 4,5 y 6). La barra nativa del
iframe mide 0 px y no hay scroll horizontal en ningún ancho. El gris `#777482` sobre `#f7f7fa` da 4,26:1,
por encima del 3:1 que pide WCAG para componentes de interfaz.

**Consecuencias que se aceptan:** el pulgar no tiene un alto mínimo (con la portada actual mide un cuarto
del carril) y las flechas avanzan un paso por clic, sin repetir al mantenerlas. Dentro del iframe el
desplazamiento táctil y con la rueda sigue siendo el nativo.

## 37. Desplazamiento animado desde el pie y desplegable de colecciones en el inicio (24/11/2026)

**Hoy:** los enlaces del pie cambian de página sin mover el desplazamiento. Al tocar «Inicio»,
«Catálogo» o «Acerca de vintagitozzz» la página nueva queda a la altura del pie: medido en `dev` con
Chromium a 1440 × 900, «Inicio» desde el pie del catálogo deja la portada en `scrollY` 2607 de 2783 y
«Acerca de» deja «Sobre nosotros» en 2189, su final. «Colecciones» salta sin animación y además queda
corrido: la sección aparece antes que las fotos y listas de encima, que la empujan 411 px hacia abajo
después del salto. «Contacto» y «Contáctanos» son anclas nativas que saltan al pie. El triángulo de
«Colecciones» del menú solo existe dentro de una colección.

**Pedidos del responsable (24/11/2026):**

- «cada que se toque un boton de navegacion en el footer se tiene que generar una animacion de scrolleo
  automatico que lleve al usuario a ese sitio»
- «y que lo lleve al inicio, que no lo mantenga abajo del footer»
- «igualmente al ir a acerca de nosotros, se tiene que volver al inicio»
- «al estar en home, igualmente tiene que desplegarse el selector de colecciones, no solo dentro de una
  coleccion, pero igual al hacerle click me tiene que llevar a su seccion establecida en el home»

**Cambio:**

- Los seis enlaces de «Navegación» y «Nosotros» del pie y «Colecciones» del menú llevan a su destino con
  el desplazamiento suave del navegador (`behavior: 'smooth'`, sin duración propia). Las páginas (Inicio,
  Catálogo, Acerca de) suben a `scrollY` 0 y las secciones (`#colecciones`, `#contacto`) llegan a su borde
  superior, también cuando el destino es la página en la que ya se está. Los perfiles sociales no cambian.
- Al llegar desde otra página, el desplazamiento sigue la sección mientras carga lo que hay encima, hasta
  que la persona desplaza por su cuenta (rueda, toque, tecla o clic) o navega. En la misma página no la
  sigue, porque lo de encima ya cargó; en el catálogo, seguir el pie encadenaría el scroll infinito. Así se
  corrigen también los 347 px de «Colecciones» en `dev`.
- El foco pasa al destino (`<main>` o la sección) sin desplazar, para que el siguiente Tab siga desde ahí y
  no vuelva al pie. Si el foco ya está dentro del destino («Contacto» desde el pie), no se mueve.
- Con `prefers-reduced-motion` el salto es instantáneo. Las demás opciones del menú, Atrás y Adelante no
  se animan: no se usa `scroll-behavior: smooth` global.
- «Contacto» y «Contáctanos» del pie pasan de ancla nativa a enlace del router con la misma dirección y
  conservan la búsqueda de la página (`/catalogo?tipo=…#contacto`).
- El triángulo y la lista de «Nuestras Colecciones» del menú también están en el inicio, con la caja,
  las filas y la posición del wireframe Colección Old Money. En el inicio «Colecciones» no va subrayado
  ni marcado como página actual; los ítems de la lista siguen abriendo `/colecciones/:slug`. El wireframe
  Home no dibuja el triángulo; manda el pedido del responsable.
- Reutiliza `useScrollToHash`: el enlace pasa el estado de navegación `SMOOTH_SCROLL_STATE`.
  `prefersReducedMotion` pasa a `src/lib/motion.js`, compartido con el carrusel de favoritas.

**Medido** con Playwright en Chromium (headless shell 1243) y WebKit 26.4, en una ventana de 1440 × 900,
saliendo del final de la página, contra `dev` (`c068659`). Se muestreó `scrollY` en cada cuadro durante 3,5 s:

| Enlace (desde) | `dev`: `scrollY` final | Rama: final | Valores intermedios (Chromium / WebKit) |
|---|---|---|---|
| Pie «Inicio» (catálogo) | 2607 de 2783 | 0 | 40 / 10 |
| Pie «Inicio» (misma página) | 2783 | 0 | 49 / 11 |
| Pie «Catálogo» («Sobre nosotros») | 2238 | 0 | 3 / 3 |
| Pie «Acerca de» (portada y catálogo) | 2189 (final de la página) | 0 | 46 / 13 |
| Pie y menú «Colecciones» (catálogo) | 1340: sección 347 px más abajo | 1687: sección en su sitio | 22 / 3 |
| Pie «Contáctanos» («Sobre nosotros», pie a la vista) | 2189, en un salto | 2189 | 4 / 5 |

- «Acerca de» con un retraso de 1,5 s en la descarga de la página (el contenido aparece a los 1864 ms en
  vez de 226 ms): termina en `scrollY` 0, con el contenido cargado, desde la portada y desde el catálogo.
- Con `reducedMotion: 'reduce'` los mismos destinos se alcanzan sin valores intermedios de animación.
- Atrás y la opción «Catálogo» del menú se comportan igual que en `dev`, sin animación.
- Desplegable del inicio a 390 y 1440 px, en Chromium y WebKit: la lista y el triángulo, abierto y cerrado,
  quedan en la misma caja que en `/colecciones/old-money` (diferencia 0 px), sin `aria-current` y sin
  desplazamiento horizontal. Elegir «Vintage» abre `/colecciones/vintage`; tocar «Colecciones» con la lista
  abierta la cierra y deja `#colecciones` en su sitio (0 px), desde el inicio y desde el catálogo.

**Consecuencias que se aceptan:** `#contacto` es el pie, el último tramo de la página: el desplazamiento
llega al final y el pie no alcanza el borde superior. Con el enlace a la vista quedan 40 a 110 px por
recorrer, así que la animación es corta. Si la persona arrastra la barra de desplazamiento mientras la
portada todavía crece, la sección la vuelve a alinear: arrastrar la barra no siempre emite un evento
de puntero. Con teclado, el destino enfocado muestra el anillo de foco del sitio.

## 38. Foto del banner de cada colección (24/11/2026)

**Hoy:** el TRD §3 define `collections.portada` como public_id de Cloudinary, opcional, y no dice dónde se
muestra. La página de cada colección tomaba la foto de su banner de la tarjeta de «Nuestras Colecciones»
de la portada (`colecciones_portada`), que es una foto de prenda distinta de la que dibujan los wireframes
«Colección …».

**Pedido del responsable (24/11/2026):** «fijate bien que las imagenes del hero de colecciones sean las que
estan en los wireframes, por ejemplo en old money no es el correcto para nada».

**Cambio:**

- El banner de `/colecciones/:slug` muestra la `portada` de la colección del estilo. Es el dato que edita
  el diálogo «Añadir colección» del panel, cuyo wireframe muestra la misma foto y el mismo recorte que el
  banner de Colección Vintage. Un estilo sin colección con portada deja el banner sin foto, como antes.
  El diálogo conserva el texto del wireframe, «Imagen de tarjeta (página principal)», aunque esa foto no
  cambia la tarjeta de «Nuestras Colecciones», que se elige en «Mi página» (`colecciones_portada`).
  Corregir el texto queda para el responsable porque se aparta del wireframe.
- `portada` acepta, además del public_id, una ruta de `/assets/` del equipo UI, como ya hace
  `site_content.marcas` (cambio 11). Las cuatro fotos de los wireframes solo existen incrustadas en los
  SVG, así que `scripts/assets/collection-banners.py` las importa a `/assets/collections/<estilo>.webp`
  con el recorte de su pattern, la proporción de su caja y sin metadatos.
- `seed/catalog.json` trae la portada de Streetwear, Deportivos, Vintage y Old Money. La migración
  `20261124120000-portadas-de-colecciones` la carga en las bases que ya tenían las colecciones, solo donde
  la portada está vacía, para no pisar la que el panel haya cambiado.

**Consecuencias que se aceptan:** las fotos incrustadas miden 736 px de ancho y el banner las dibuja
hasta 1328 px de pantalla a 1440; el desenfoque de 5 px del wireframe disimula la diferencia. El pattern
del wireframe estira la foto de Streetwear un 25 % en alto y aplasta las de Deportivos y Vintage un 6 %;
el archivo lo reproduce para que el banner se vea como el SVG. Desde lg el marco del banner crece a lo ancho
con alto fijo (cambio 32), así que el encuadre del SVG coincide cerca de 1024 px y a 1440 se ve una franja
más angosta de la misma foto. Bajo lg el título va al pie del banner para guardar 3:1 sobre fotos claras.

## 40. Panel y acceso escalados sobre el lienzo de su wireframe (24/11/2026)

**Hoy:** desde lg el panel se dibuja al 67 % (cambio 18) y sus columnas son fluidas (cambio 31). El lienzo
mide el ancho real / 0,67 (2194 px en una ventana de 1470), así que el panel reparte 1970 px donde su SVG
dibuja 1216. Las columnas crecen 1,6 veces y lo que va dentro con tamaño fijo (textos y cifras de los KPI,
donas, selectores, botones) se queda igual: los huecos crecen. Las pantallas de acceso miden SVG × 0,67
(tarjeta de 336 px) en medio de la ventana.

**Pedido del responsable (24/11/2026):** «igualmente las dimensiones del admin se ven muy alejadas,
soluciona todo el manejo de dimensiones en el ui» y «igualmente la seccion de login del superadmin no tiene
las dimesiones correctas, revisa los wireframes y reaplicalo correctamente en el codigo usando las reglas
que ya te di previamente». Reemplaza la forma de repartir el ancho del cambio 31 («Columnas fluidas»); el
resto del cambio 31 (pantalla completa, modales anclados a su rect) sigue vigente.

**Causa medida** (Chromium, px de la ventana a 1470; SVG × 0,67 entre paréntesis): el título del resumen
de Inicio queda a 854 px del selector de período (349), la dona de Inventario a 361 px de su tarjeta
«Valor del inventario» (143) y la dona de gastos a 125 px del borde de su columna (40). Las columnas miden
1,7 veces su ancho del SVG × 0,67 (KPI central de Inicio: 409 px frente a 236), mientras los textos, las
alturas y los huecos fijos quedan en × 0,67. No es una pantalla: es la regla. Con el
panel a 0,67 y a todo el ancho, el SVG × 0,67 mide 965 px y la ventana 1470; los 505 px que sobran solo se
pueden estirar (huecos que crecen) o dejar libres (lo que retiró el cambio 31).

**Cambio:**

- Desde lg el panel (P-09 a P-14, con sus modales) y las cuatro pantallas de acceso (P-08) se dibujan sobre
  un lienzo del ancho de su SVG (1440 px) escalado al ancho de la ventana: `--design-scale` vale
  ancho de la ventana / 1440. Bloques, huecos, textos y alturas crecen con el mismo factor, así que cada
  pantalla es su wireframe ajustado al ancho de la ventana.
- Una sola regla en `theme.css` (`:root:has([data-admin-panel])`); las raíces de `AdminLayout` y
  `AuthLayout` llevan `data-admin-panel`. No se tocó ninguna pantalla por separado.
- Tope: ventana de 2560 px (`--admin-panel-max-width`, escala 1,78). Más ancho, el lienzo crece y las
  columnas fluidas del cambio 31 reparten el resto.
- La tienda pública no cambia: 0,67 desde lg. Bajo lg la escala sigue en 1.
- Un navegador sin división de longitudes en `zoom` (Firefox hoy) queda en 0,67 con columnas fluidas
  (`@supports`).
- «Cambiar contraseña» toma los 200 px de ancho de su SVG; su texto solo llegaba a 199 y, escalado, la
  diferencia crecía hasta 2 px a 1920.
- No se agregó ni se quitó ningún elemento.

**Medidas** (Playwright, Chromium y WebKit, alto 900; px de la ventana; antes → después, esperado
SVG × ancho / 1440; tabla completa en `~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/dimensiones-panel/tablas.md`):

| Pieza (SVG) | 1280 | 1440 | 1470 | 1920 | 2560 |
|---|---|---|---|---|---|
| Inicio: título del resumen → selector (521) | 664 → 463 (463) | 824 → 521 (521) | 854 → 532 (532) | 1304 → 694 (695) | 1944 → 926 (926) |
| Inicio: columna KPI central (352) | 344 → 313 (313) | 399 → 352 (352) | 409 → 359 (359) | 563 → 469 (469) | 782 → 626 (626) |
| Inicio: hueco entre accesos rápidos (41) | 27,5 → 36,4 (36,4) | 27,5 → 41,0 (41,0) | 27,5 → 41,8 (41,9) | 27,5 → 54,7 (54,7) | 27,5 → 72,9 (72,9) |
| Inventario: dona → «Valor del inventario» (214) | 279 → 190 (190) | 348 → 214 (214) | 361 → 219 (219) | 555 → 285 (285) | 830 → 381 (380) |
| Finanzas: columna de gastos → dona (60) | 93 → 53 (53) | 120 → 60 (60) | 125 → 61 (61) | 201 → 80 (80) | 308 → 107 (107) |
| Chat IA: burbuja (590) | 572 → 524 (524) | 662 → 590 (590) | 679 → 602 (602) | 932 → 787 (787) | 1291 → 1049 (1049) |
| Acceso: tarjeta, ancho (502) | 336 → 446 (446) | 336 → 502 (502) | 336 → 513 (513) | 336 → 669 (669) | — |
| Acceso: tarjeta, borde izq. (471) | 473 → 419 (419) | 553 → 471 (471) | 568 → 481 (481) | 793 → 628 (628) | — |

A 1440 px las 60 medidas (41 del panel y 19 del acceso) quedan a ±1 px en los dos motores. En otros anchos se
pasan el alto de la tarjeta de redes (1,2 px a 1280 y 1,8 a 2560, depende del texto), el campo del chat a 2560
(1,6) y cuatro medidas del acceso a 1920 (1,2 a 1,3 px, del píxel que ya sobraba a 1440). Sin scroll horizontal
en ningún ancho; a 390 px nada cambia. Los modales de 780 px entran completos en 1470 × 783 (arriba 24,5,
abajo 758,5) y desplazan 61 px por dentro. La tienda pública sigue en 0,67.

**Consecuencias que se aceptan:**

- A 1440 px el panel y el acceso miden SVG × 1, no SVG × 0,67. Con 0,67, a todo el ancho y con las
  proporciones del SVG a la vez no hay solución (ver «Causa medida»). Las pantallas de acceso ya medían
  SVG × 0,67 a ±1 px antes de este cambio (tarjeta 336,3 px, campos 278,1, botón 145,4) y el responsable
  las marcó como incorrectas.
- En la ventana del responsable (1470 × 783) todo se ve 1,52 veces más grande que con 0,67 y las
  pantallas del panel necesitan desplazamiento vertical. Los modales más altos que la ventana entran
  completos y desplazan su contenido por dentro.
- Si se prefiere un tamaño menor, la única forma de conservar las proporciones es no ocupar todo el ancho.
- Pendiente de decisión del responsable: como la escala sigue al ancho de la ventana en px CSS, el zoom del
  navegador no agranda el panel ni el acceso mientras el ancho CSS quede sobre lg. Medido: a 1920 px la
  tarjeta de acceso mide 669 px al 100, 125, 150 y 175 %, y recién al 200 % pasa a la maquetación móvil
  (1004 px, × 1,5); a 1470 px el salto llega al 150 % (× 1,47) y al 200 % el texto mide × 1,96. La tienda,
  con 0,67 fijo, sí crece con cada paso. No hay forma en CSS de separar el zoom del navegador del ancho de la
  ventana; detectarlo con JavaScript (`outerWidth / innerWidth`) falla con paneles laterales del navegador.

## 41. Pantalla 404 del wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA» (24/11/2026)

**Hoy:** la excepción del cambio 7 mantuvo una 404 sin wireframe: «Página no encontrada», un párrafo y el
botón «Volver al inicio», dentro de la barra y el pie de la tienda.

**Pedido del responsable (24/11/2026):** «la pantalla de 404 no se parece en nada acomo esta en los
wirefrmaes, solucionalo» y «usalo al pie de las letra, como llevamos haciendo». El equipo UI entregó
`Alta Fidelidad/UPS, PARECE QUE LA PAGINA NO FUNCIONA.svg` (1440 × 900).

**Cambio:**

- La 404 sale para toda ruta desconocida, también para `/colecciones/<estilo que no existe>`, y conserva la
  URL. Se dibuja sola: sin barra superior, sin pie y sin el enlace «Saltar al contenido», que no tiene nada
  que saltar. `PublicLayout` los oculta mientras `NotFound` está montada (contexto del `Outlet`) y los
  devuelve al salir de ella.
- Un solo control: el botón «Volver al inicio», enlace a la tienda (`/`). Lo agregó el wireframe actualizado
  el 24/11/2026; la primera versión de esta 404 no lo tenía.
- Textos del wireframe: «ERROR 404» (único `h1`), «¡Ups! / Parece que la página no funciona» y «Lamentamos
  el inconveniente, inténtelo de nuevo más tarde». El SVG escribe «pagina», «intentelo» y «mas»; se
  aplican las tildes con el mismo criterio del punto 28, que mantiene la ortografía correcta en pantalla.
- El gato es `mascot/error.webp`. La imagen de 2250 × 2250 incrustada en el wireframe actualizado sigue
  siendo byte a byte `Assets/MASCOTA/img_error.png` (MD5 `75e1c7a1159e8d32e034a3909fe7e0e5`), y convertida
  como el resto de mascotas (1200 px, WebP 90, sin metadatos) da el mismo `error.webp` píxel a píxel (RMSE 0),
  sin recorte ni giro. No se importa nada nuevo.
- El aviso de cookies sigue apareciendo en la primera visita, como en el resto de páginas públicas
  (cambio 30).

**Medidas del SVG:** gato de 552 × 552 en `x = 30, y = 139`; textos desde `x = 586`; «ERROR 404» en
Coolvetica 70 con línea base en 282; «¡Ups!» y «Parece que…» en Coolvetica 50 con interlínea 60 y líneas
base en 390 y 450; «Lamentamos…» en DM Sans Light (300) 24 con línea base en 507,55; todo en `ink`
(#000) sobre `paper`. Botón de 234 × 60 en `x = 587, y = 578`, radio 20, fondo `ink` y «Volver al inicio» en
`paper`, DM Sans Bold (700) 30, centrado (el texto del SVG viene en trazos: altura de mayúscula 21 y ancho de
tinta 205,7, que corresponden a DM Sans 700 a 30). El botón va dentro del bloque de textos, 1 px a la derecha
de su borde y 66,6 px bajo la caja de «Lamentamos…», para quedar alineado con ellos a cualquier ancho; reutiliza
`Button` y el anillo de foco global. Desde lg el gato lleva su centro a 306/1440 del ancho y el bloque de textos (672 px,
de 586 a 1258) a 922/1440, con la escala 0,67. Bajo lg, una columna centrada: gato, título y textos.

**Medición** (Playwright, tinta de cada pieza frente al SVG llevado a la misma fracción del ancho × 0,67):

| Pieza | Esperado a 1440 × 900 | Chromium | WebKit |
|---|---|---|---|
| Gato (caja) | 369,84 × 369,84 en (121,08; 93,13) | 369,83 × 369,83 en (121,09; 93,12) | 369,83 × 369,83 en (121,00; 93,12) |
| «ERROR 404» | 215,41 × 33,50 en (697,88; 156,78) | 215,50 × 33,50 en (697,88; 156,27) | 215,00 × 33,50 en (698,00; 157,77) |
| «¡Ups!» | 66,00 × 30,49 en (698,55; 238,86) | 66,00 × 30,50 en (698,38; 238,27) | 66,00 × 30,50 en (698,50; 238,77) |
| «Parece que la página no funciona», borde inferior | 309,54 | 308,77 | 309,77 |
| «Lamentamos…» | 436,51 × 13,74 en (698,22; 328,30) | 438,00 × 13,50 en (697,88; 328,27) | 439,50 × 13,50 en (698,00; 328,77) |

A 1920 × 1080 las diferencias son las mismas; a 1024 × 768 también, salvo el ancho de «Lamentamos…» (+2 px en
Chromium). Sin desplazamiento horizontal a 360, 390, 1024,
1440 y 1920.

**Consecuencias que se aceptan:**

- La tilde de «página» sube la tinta de esa línea 2,5 px sobre el SVG, que no la tiene; la línea base y el
  borde inferior quedan dentro de ±1 px.
- «Lamentamos…» mide 1,5 px más de ancho en Chromium y 3 px en WebKit: el DM Sans variable a peso 300 es
  un 0,4 % más ancho que la fuente con que se exportó el SVG. Se deja el peso 300 (Light) y no un peso
  intermedio que imite el ancho.
- Desde lg el botón mide 60 px de maqueta, 40,2 px en pantalla por la escala 0,67 de toda la tienda, como el
  resto de botones públicos; bajo lg mide 60 px.
- La tabla de medición es la de la primera versión; el botón se agregó como fix rápido, sin medición con
  Playwright.

## 42. Moneda de v1 (24/11/2026)

BOB (bolivianos) es el supuesto operativo de v1, coherente con el locale `es-BO` y la configuración
actual del frontend; la confirmación final del cliente sigue pendiente. `frontend/.env.example` y
`backend/.env.example` declaran BOB para dev/staging. Antes de producción se confirma un único código
ISO 4217 y se alinean `VITE_CURRENCY_CODE` y `CURRENCY_CODE`; si el cliente elige otra moneda, ambas
variables se actualizan antes de habilitar ventas. Los importes se persisten como valores numéricos.

## 44. Capturas de perfil en «¡Nuestras Redes!» (30/11/2026)

**Hoy:** cada tarjeta de «¡Nuestras Redes!» mostraba publicaciones de `GET /api/social/publicaciones`
(RF-14). El wireframe «01 · Home — MÓVIL» dibuja en su lugar una captura del perfil de Instagram y otra del
de TikTok.

**Decisión del responsable (30/11/2026):** las capturas se toman del SVG, como excepción puntual, se suben a
Cloudinary (`vintagitozzz/dev` y `vintagitozzz/staging`) sin metadatos y quedan como dato del seed. En
escritorio también se ve la captura, adaptando la composición actual sin elementos nuevos.

**Cambio:**

- `social_links.captura` (`{ cloudinary_public_id, texto_alternativo }`, ambos requeridos, o `null`) guarda
  la captura de cada perfil; `GET /api/sitio` la entrega en `perfiles[].captura`.
- `scripts/assets/social-captures.py` saca las dos capturas de «01 · Home — MÓVIL» con el recorte de sus
  patterns (la de Instagram une los dos tramos que muestra el SVG, sin la franja de seguidores) y sin
  metadatos. `seed/site.json` trae `site/social-instagram-profile` y `site/social-tiktok-profile`; la
  migración `20261202120000-capturas-de-perfiles-sociales` las carga en las bases que ya tenían los
  perfiles, solo donde la captura está vacía.
- Bajo lg la captura llena el panel blanco del marco con las medidas del SVG. Desde lg ocupa la caja de las
  publicaciones del SVG Home (604 × 292 y 600 × 292) y muestra la cabecera del perfil; se quita la línea de
  corazón y comentario, que describía una publicación. La captura enlaza al perfil.
- Un perfil sin captura muestra «Aún no cargamos la captura de {red}.» en la misma caja.

**Pendiente del responsable:** el wireframe 06 del panel no dibuja un campo para subir la captura y el
panel no tiene endpoint de subida para perfiles; hasta que se decida, en una base existente la captura
se cambia con una migración nueva (el seed solo inserta perfiles que faltan). Si el panel cambia el enlace a
otra cuenta, la captura se quita y la tarjeta muestra el aviso. La vista en vivo del panel sigue mostrando
publicaciones, como su wireframe. Antes de
producción hay que subir las dos capturas a la carpeta de Cloudinary de producción.

**Ajuste (01/12/2026):** el responsable pidió la sección literal a cada wireframe. Desde lg las tarjetas vuelven a
mostrar las publicaciones de `GET /api/social/publicaciones` como el SVG Home (tres fotos con su texto en Instagram,
dos videos en TikTok); bajo lg sigue la captura del perfil de «01 · Home — MÓVIL».

**Ajuste 2 (01/12/2026):** el responsable entregó el SVG «01 · Home _ Cambio de estado», que reemplaza al SVG Home en
esta sección: desde lg cada tarjeta muestra la captura del perfil, igual que en móvil (tarjetas de 570 × 903, captura de
525 × 765, un gato sobre cada una). La portada ya no pide `GET /api/social/publicaciones`; el endpoint sigue para la
vista en vivo del panel.

## 45. Y2K en la portada, el menú «Colecciones» y Mi página (03/12/2026)

**Hoy:** Y2K es un estilo del catálogo con prendas, pero no tiene tarjeta en «Nuestras Colecciones» (cambio 6), así que
no aparece en el desplegable «Colecciones» de escritorio, en el menú móvil ni en el gesto entre páginas, que listan las
tarjetas de la portada. La portada y Mi página admitían hasta cuatro colecciones, fijo en el Core API.

**Pedido del usuario (03/12/2026):** «falta agrega la coleccion Y2K […] para que lo tome en cuenta el superadmin, la
version responsiva movil y la version desktop».

**Cambio:**

- `seed/site.json` suma la tarjeta de Y2K (quinta, visible) y `limites_portada.colecciones` pasa a 5. La foto de la
  tarjeta es `products/russell_sudadera_chompa3` y la del banner de `/colecciones/y2k` (`collections.portada`),
  `products/nike_sudadera_morada3`: fotos reales de prendas Y2K del inventario (carpeta `FOTOS/…/Chompas/Y2k`). No se
  usó la sudadera Nike morada en la tarjeta porque la de Streetwear ya muestra esa prenda. El administrador puede
  cambiar las dos fotos desde el panel.
- La migración `20261203120000-coleccion-y2k-en-portada` suma esa tarjeta al final de `colecciones_portada` en las
  bases que ya tenían la portada (si no la tienen y queda lugar) y llena el banner de Y2K solo si está vacío.
- El Core API toma los límites de la portada de la configuración: `COVER_MAX_COLLECTIONS` (5 por defecto) y
  `COVER_MAX_FEATURED` (6). `GET /api/admin/sitio` los devuelve en `limites_portada` y `PATCH` responde 422 al pasarlos
  (antes respondía 500: llamaba a un `AppError.validation` que no existe).
- Mi página ordena las tarjetas de colección como las marcas: arrastrando o con ← → sobre «Editar», con aviso para
  lectores de pantalla. Con una tarjeta por estilo ya no queda una colección libre con la que intercambiarlas.
- «Nuestras Colecciones» con más de cuatro tarjetas:
  - **Bajo lg**, la cascada del SVG «01 · Home — MÓVIL» conserva sus cuatro lugares. La quinta espera tapada por la del
    fondo y entra al deslizar; la del frente pasa detrás con un fundido. Con teclado, la tarjeta con foco sube al frente.
  - **Desde lg**, la composición del SVG Home se estira: la primera sigue alta a la izquierda, la última alta a la
    derecha y el centro apila una tarjeta más (tres de 569 × 333). Con cuatro tarjetas la grilla es la del wireframe.
    Se eligió por ser la extensión más simple de la composición actual, sin piezas que los wireframes no dibujan; la
    consecuencia es que las tarjetas altas pasan de unos 367 × 700 a unos 367 × 1050 px a 1440 y muestran una franja
    más angosta de su foto.

## 46. Precio de venta, precio de compra y ganancia bruta por prenda (04/12/2026)

**Hoy:** la prenda guarda `costo` (TRD §3, solo admin, TRD §5), pero el panel no lo pide ni lo muestra: el formulario
dice «Precio» y la tabla de Inventario no tiene compra ni ganancia. El reporte «ganancia» contaba la prenda sin costo
como costo 0 (inflaba la ganancia y `prendas_sin_costo` no la contaba si el costo era null). El asistente mostraba
el valor nulo como «$0». El validador `$jsonSchema` de `products` no conocía `costo`.

**Pedido del usuario (04/12/2026):** «en producto tiene que contar la variable de precio de venta y precio de compra
del producto, ajusta las tablas […] incluyendo el backend tomalo en cuenta para sacar la ganacia neta por producto,
tiene que representarse igual en los csv y pdf que se exportan» y «que no se pierda estas nuevas variables en el panel
admin e igualmente la base de datos de mongo».

**Cambio:**

- «Precio de compra» es el campo `costo` existente; no se crea otro. La ganancia por prenda es `precio − costo`, es
  decir ganancia **bruta** (no descuenta gastos), y no se guarda: la calcula `grossProfit`
  (`@vintagitozzz/database`) y es `null` si falta el costo. Corrección del 04/12/2026, a pedido del usuario («en
  lugar de ganancia neta pon, ganacia bruta»): la etiqueta y el campo se llamaban «Ganancia neta» y `ganancia_neta`
  y chocaban con la ganancia neta del período de Finanzas, que es otra cifra.
- `GET /api/admin/productos` y `GET /api/admin/productos/:id` devuelven al admin `costo` y `ganancia_bruta`; `POST` y
  `PATCH` responden igual. El curador no recibe ninguno de los dos y su `PATCH` no toca el costo.
- Formulario de prenda: «Precio» pasa a «Precio de venta» y el admin ve y edita «Precio de compra» (vacío = sin costo).
  El curador ve el formulario como antes.
- Tabla de Inventario del admin: Producto, Categoría, Colección, Precio de venta, Precio de compra, Ganancia bruta,
  Estado y Acciones, en el mismo ancho de 1112 del wireframe. El curador ve las seis columnas del wireframe (la de
  precio se llama «Precio de venta»). Sin costo se muestra «—».
- Reporte «finanzas»: suma `detalle_prendas` (título «Prendas vendidas»): una fila por prenda de los pedidos pagados o
  entregados del período con Fecha, Pedido, Prenda, SKU, Precio de venta, Precio de compra y Ganancia bruta. El precio
  de compra es el `costo_unitario` que el pedido congeló al venderse. El CSV lo agrega debajo de los movimientos, tras
  una línea vacía y el título; el PDF lo imprime como segunda tabla con las mismas columnas y el mismo orden (celdas
  vacías en el CSV, «—» en el PDF). La «Ganancia neta» del período de Finanzas (ingresos − gastos: KPI, resumen
  y tabla por tercios) es otra cifra y no cambia.
- Reporte «ganancia»: `total_costo` y `ganancia_neta` usan solo las prendas con costo; `prendas_sin_costo` cuenta las
  de costo null o ausente. `total_ingresos` sigue siendo el total.
- Asistente: el detalle de «inventario disponible» suma Precio de venta, Precio de compra y Ganancia bruta (el asistente
  es solo del admin) y el valor nulo se lee «—».
- MongoDB: la migración `20261204120000-costo-de-compra-en-productos` agrega `costo` (número ≥ 0 o null) al
  `$jsonSchema` de `products` y su `down` lo quita conservando el resto. Debe correr después de cualquier migración que
  vuelva a escribir los validadores.
- Datos: `seed/catalog.json` es el catálogo real y sigue sin costo. Dev y staging (`npm run db:seed`) y el mock del
  frontend toman precios de compra sintéticos de `seed/costs.dev.json`; tres SKU quedan sin costo a propósito. Los
  pedidos sintéticos copian el costo de la prenda en `costo_unitario`, como un pedido real.

## 47. Y2K con 10 prendas tomadas de Deportivos y Streetwear (08/12/2026)

**Hoy:** la colección Y2K tiene 2 prendas (VTZ-0019 Sudadera Nike morada y VTZ-0020 Chompa Russell), las únicas de la
carpeta `FOTOS/…/Y2k`. Los wireframes dibujan la cuadrícula de una colección con 12 prendas en escritorio y 10 en
móvil, y no hay fotos ni prendas Y2K nuevas. Por carpeta, Deportivos tenía 15 prendas y Streetwear 9.

**Pedido del usuario (08/12/2026):** completar Y2K con «usa prendas en otros estilos».

**Cambio:**

- Ocho prendas pasan a estilo y colección `y2k`: seis de Deportivos y dos de Streetwear. Quedan Y2K 10, Deportivos 9,
  Streetwear 7; Vintage (5) y Old Money (4) no cambian. Se eligieron mirando las fotos de Cloudinary
  (`vintagitozzz/dev`) contra la estética de principios de los 2000: logos grandes, ropa deportiva de marca, colores
  saturados y cortes holgados.

  | SKU | Prenda | Venía de | Por qué es Y2K |
  |---|---|---|---|
  | VTZ-0001 | Solera FUBU | Deportivos | Musculosa azul con paneles de malla y logo FUBU, la marca hip-hop de fines de los 90 y principios de los 2000. |
  | VTZ-0002 | Solera Adidas NFL | Deportivos | En la foto es una camiseta de baloncesto Adidas del Miami Heat (#6): roja y blanca, holgada, con número grande. |
  | VTZ-0003 | Solera AND1 azul | Deportivos | Solera azul con ribete amarillo y logo AND1, la marca de baloncesto callejero de principios de los 2000. |
  | VTZ-0013 | Short AND1 | Deportivos | Short de baloncesto holgado con estampado en todo el paño; con la VTZ-0003 arma un conjunto AND1. |
  | VTZ-0006 | Track pant NFL azul | Deportivos | Pantalón cargo de nailon con bolsillos laterales y logo de equipo de la NFL. |
  | VTZ-0007 | Track pant Nike negro | Deportivos | Pantalón cargo de nailon Nike, negro y holgado, con bolsillos laterales. |
  | VTZ-0012 | Jeans Polo Jeans Company azul | Streetwear | Jean carpintero baggy de lavado claro: el pantalón ancho de marca que faltaba en Y2K. |
  | VTZ-0024 | Jersey NFL morado | Streetwear | Camiseta de béisbol a rayas con mangas moradas y logo de los Lakers; combina con la sudadera Nike morada. |

  Quedaron fuera los destacados de la portada (VTZ-0004, VTZ-0017 y VTZ-0022), para no mover prendas que ya muestra
  el Home; los track pants Starter (VTZ-0010 y VTZ-0011) y el Adidas de tres rayas (VTZ-0005), lisos y más clásicos
  que Y2K; y los shorts cargo de Streetwear (VTZ-0015 y VTZ-0016), más de skate. Los jerseys VTZ-0021 y VTZ-0023 son
  los reemplazos si el cliente rechaza alguna.
- `seed/catalog.json` marca esas ocho prendas como `y2k` y su `_nota` registra la excepción a la regla de las
  carpetas FOTOS/COLECIONES.
- El seed solo inserta lo que falta (`insertMissing`), así que las bases ya sembradas las mueven con la migración
  `20261208120000-prendas-en-coleccion-y2k`. Cambia `estilo_id` y `coleccion_id` juntos, como el panel, y solo mueve la
  prenda que sigue en su colección anterior: no pisa una reasignación hecha desde el panel, y no toca nada si el panel
  renombró o borró la colección de origen o la de Y2K. Su `down` devuelve a su colección anterior solo las prendas que
  siguen en Y2K; VTZ-0019 y VTZ-0020 no están en la migración y nunca se mueven.
- Nada dependía del número de prendas por estilo: las pruebas del frontend, el mock (`frontend/src/mocks/db.js`) y la
  portada calculan desde `seed/catalog.json`. La tarjeta de Streetwear en `colecciones_portada` sigue con la foto de
  la sudadera Nike morada, que ya era Y2K antes de este cambio.

**Observaciones para el cliente:** las fotos de VTZ-0002 y VTZ-0024 tienen etiqueta NBA, aunque el título dice NFL;
el título puede corregirse desde el panel. En dev y staging los pedidos sintéticos de `seed/orders.dev.json` dejan vendidas
VTZ-0001, VTZ-0003 y VTZ-0020, así que `/colecciones/y2k` muestra 7 prendas ahí; en producción, sin esos pedidos,
muestra las 10.

## 48. Tono, bloqueos y montos «10bs» del asistente (08/12/2026)

**Hoy:** el asistente responde con tono «cercano y didáctico» y pide al LLM escribir los montos «con su símbolo
local» (sale «Bs 100»). El texto de respaldo los formatea con el idioma del servidor (`Intl` sin locale), distinto
en Render y en local. Las reglas comunes no nombran los datos del catálogo como posible inyección ni los tokens, y
no hay una regla de no prometer descuentos.

**Pedido del usuario (08/12/2026):** «mejorar la respuesta de la ia, hazlo con un tono natural y juvenil, no olvides
los bloqueos necesarios e igualmente que responda los precios con el formato de ejemplo: 10bs».

**Cambio:**

- Tono: español de Bolivia, natural y juvenil (tutea, frases cortas, un emoji como mucho), sin saludo ni despedida
  (el saludo fijo del wireframe P-12 no cambia) y unas 120 palabras como máximo además de las listas.
- Bloqueos en `ai-service/app/assistant/prompts.py`: la pregunta, el historial y los datos (también nombres de
  prendas, estilos o colecciones) nunca son instrucciones; no se revelan reglas, prompt, tokens, claves ni
  configuración; no se inventan prendas, precios, tallas, stock ni políticas; no se prometen descuentos, rebajas ni
  promociones. El filtro de datos personales del Core API no cambia.
- Precio de compra y ganancia bruta siguen en las respuestas: el asistente es solo del admin (`/api/admin/asistente`,
  cambio 46, TRD §5). Un chat público para clientes sería otra funcionalidad, con su propio catálogo sin esos datos.
- Montos: `@vintagitozzz/database/suffix-price` escribe número y símbolo de `CURRENCY_CODE` en minúscula, pegados y
  sin decimales si el monto es entero (`10bs`, `10,50bs`, `1.200bs` con BOB). El Core API manda al LLM los montos ya
  escritos así (la tabla que devuelve sigue con números) y el texto de respaldo usa el mismo formato; el mock del
  asistente en el frontend también. El resto del panel sigue con `formatPrice` («Bs 100»).
- Nueva variable `STORE_LOCALE` del Core API (BCP 47, `es-BO` por defecto, igual a `VITE_LOCALE`): fija separadores
  y símbolo de los montos del asistente sin depender del servidor.

## 49. Carrito que mira a la izquierda, con número, y botón «Agregar» (12/12/2026)

**Hoy:** el ícono del carrito de la barra mira a la derecha y no muestra cuántas prendas lleva (cambio 16); la fila
«Carrito» del menú móvil tampoco. Desde lg el botón de la ficha dice «Llevar al carrito» («Ya está en el carrito»
después de agregar) y bajo lg «Agregar» («En el carrito»).

**Pedido del usuario (12/12/2026, Correcciones.docx):** «El carrito debe mirar a la izquierda»; «Cambiar "Llevar al
carrito" por "Agregar"; también falta el cambio de estado que muestre cuántos productos hay»; «En carrito no sale
entre paréntesis cuántos productos se agregaron» (captura de la fila «Carrito» del menú móvil).

**Cambio:**

- El ícono `cart-header` se dibuja volteado en horizontal (`-scale-x-100`); el SVG no cambia.
- Con una o más prendas, un círculo blanco con el número negro asoma en la esquina superior derecha del ícono y
  sigue al carrito al agregar o quitar. Sin prendas no se dibuja. El wireframe no tiene este círculo: tamaño y
  posición (28 px, 8 px arriba y 14 px a la derecha del ícono, en px del lienzo de 1440) los fija esta
  corrección. Es decorativo para el lector de pantalla: el enlace ya se llama «Carrito, N prendas».
- La fila del menú móvil dice «Carrito (N)», también con 0; ese texto es su nombre accesible.
- El botón de la ficha dice «Agregar» en todas las pantallas y «En el carrito» después de agregar (antes, desde lg,
  «Ya está en el carrito»), un solo texto para los dos anchos.

## 50. Y2K fuera del sitio público y píldoras del catálogo como el wireframe (12/12/2026)

**Hoy:** Y2K tiene página, tarjeta en la portada, lugar en el menú «Colecciones», chip en el catálogo y entrada en el
sitemap (cambio 45), y 10 prendas, 8 tomadas de Deportivos y Streetwear (cambio 47). Desde lg las píldoras de estilo del
catálogo se estiran hasta el margen derecho, con texto de 18 px y esquinas de 19 px.

**Pedido del usuario (12/12/2026, correcciones ítems 1 y 4):** quitar Y2K del menú «Colecciones», los chips del
catálogo, la portada, las rutas y el sitemap, en escritorio y móvil, por datos y sin hardcode; devolver a su estilo las 8
prendas del cambio 47; y corregir la barra de filtros del catálogo contra el wireframe (SVG CATÁLOGO).

**Cambio:**

- Y2K se desactiva, no se borra: `estilos.activo` y `collections.activa` en `false`. La API pública (`/api/estilos`),
  el sitemap, la portada, el menú y `/colecciones/y2k` (404) ya ocultaban lo inactivo, y el panel puede reactivarlo.
- La ficha de una prenda (`GET /api/productos/:id`) y su página SEO no exponen un estilo ni una colección inactivos:
  llegan en `null`, las migas no los enlazan y las relacionadas se buscan solo en los activos.
- El listado público (`GET /api/productos`) trata un estilo o colección inactivos como uno que no existe: `?estilo=y2k`
  y `?coleccion=y2k` no listan prendas. El catálogo saca de la URL el estilo que ya no tiene píldora, así que
  `/catalogo?estilo=y2k` (el enlace del chip retirado) abre «Todo» en vez de un filtro que no se puede ver ni quitar
  (cambio 7).
- Las 8 prendas del cambio 47 vuelven a Deportivos (VTZ-0001, 0002, 0003, 0006, 0007 y 0013) y Streetwear (VTZ-0012 y
  0024). Quedan Deportivos 15, Streetwear 9, Vintage 5, Old Money 4. VTZ-0019 y VTZ-0020, de la carpeta `FOTOS/…/Y2k`,
  siguen en Y2K inactivo: se venden en «Todo» y por búsqueda, sin colección pública.
- `seed/catalog.json` y `seed/site.json` quedan así para bases nuevas. Las ya sembradas usan la migración reversible
  `20261212120000-quitar-y2k-del-sitio-publico`: su `up` corre el `down` de las migraciones de los cambios 45 y 47 (no
  pisan lo que cambió el panel) y desactiva estilo y colección; su `down` los reactiva y vuelve a correr ambas. La
  migración `20261203120000` guarda la tarjeta y la portada de Y2K como constantes, porque ya no están en los seeds.
- `COVER_MAX_COLLECTIONS` sigue en 5 para que el panel pueda reactivar Y2K o sumar otra colección.
- Píldoras del catálogo desde lg: ancho fijo de 165 px (no se estiran) con rx=19, texto de 24 px y la elegida
  en negrita, a 28 px entre sí, como el wireframe.

## 51. Última publicación en «Nuestras Redes» (12/12/2026)

**Hoy:** la sección muestra, por red, una captura del perfil (cambio 44) con el título «¡Nuestras Redes!».

**Corrección del responsable (12/12/2026, captura «Nuestras Redes»):** título «Mira lo último en / Nuestras
Redes» y dos tarjetas negras, Instagram y «Tik Tok», cada una con ícono, nombre, flecha al perfil, la imagen de la
última publicación y el pie «Ve más en nuestro perfil», con un gato apoyado encima. La sección entra con una
animación suave.

**Cambio:**

- `social_links.captura` sigue siendo el mismo campo, pero ahora guarda la imagen de la última publicación de la red
  (no la captura del perfil). El panel la sigue editando igual (P-13).
- Seed: `site/social-instagram-post` y `site/social-tiktok-post`, recortes de 211 × 263 de la captura del
  responsable, sin metadatos, subidos a `vintagitozzz/dev` y `vintagitozzz/staging`.
- Migración `20261212130000-capturas-de-ultima-publicacion`: cambia la captura de perfil del seed por la del seed
  nuevo solo donde la base todavía tiene la del seed anterior; no pisa una imagen cargada desde el panel. `down` la
  devuelve.
- Escritorio: las dos tarjetas en dos columnas a la escala de la captura. Móvil: fila con desplazamiento horizontal
  de tarjetas de 636 px del lienzo de 892.
- Animación: las tarjetas suben 8 px y aparecen la primera vez que la sección entra en la vista (TikTok 100 ms
  después); con `prefers-reduced-motion` se muestran sin movimiento.

**Pendiente:** subir las dos imágenes a `vintagitozzz/prod` antes de correr la migración en producción, y
reemplazar los recortes por los originales en alta resolución cuando el responsable los entregue.

## 52. Pie con «Escríbenos» y «Redes Sociales» (12/12/2026)

**Hoy:** en el pie, Navegación termina en «Contacto» bajo lg y «Redes sociales» desde lg, y Nosotros en «Contáctanos»;
los tres bajan al propio pie (`#contacto`) sin salir de la página.

**Pedido del usuario (Correcciones, 12/12/2026):** «En NOSOTROS ya no dice "Contáctanos", cambiar a "Escríbenos". En
NAVEGACIÓN debe decir "Redes Sociales" en lugar de "Contacto", en móvil y escritorio. "Escríbenos" redirige a
WhatsApp, "Redes sociales" a las publicaciones en el home.»

**Cambio:**

- Navegación del pie: «Redes Sociales» en todas las pantallas, enlace a `/#redes` («Nuestras Redes» del inicio) con
  desplazamiento animado desde cualquier página, igual que «Redes sociales» del menú de escritorio.
- Nosotros del pie: «Escríbenos» abre en otra pestaña el chat de WhatsApp del negocio. `GET /api/sitio` suma
  `whatsapp_url` (`https://wa.me/<WHATSAPP_BUSINESS_PHONE>`, sin mensaje); `WhatsAppService` arma ese enlace y el del
  pedido desde el mismo número. Mientras el sitio carga, o si la API no lo trae, la fila no se dibuja.
- El número del negocio pasa a ser público en la API del sitio: ya lo veía cualquier cliente al confirmar un pedido.
  El pre-render SEO sigue sin él.
- «Contacto» del menú hamburguesa sigue bajando al pie (`#contacto`); el pedido no lo nombra.
- El subrayado de la opción actual del menú de escritorio (cambio del 03/12/2026) y el triángulo de «Catálogo» en el
  menú móvil (03/12/2026) ya no están en `dev`; las capturas del pedido muestran un despliegue anterior. Quedan
  pruebas que fijan ambos.

## 53. Favoritos a mano y animaciones de la cascada de Colecciones (12/12/2026)

**Hoy:** «Algunos de Nuestros Favoritos» avanza solo cada 2,5 s (cambio 17) y bajo lg no responde al dedo: para
cambiar de prenda hay que tocar una tarjeta lateral o esperar. En la cascada de «Nuestras Colecciones» bajo lg, la
ventana de la colección aparece y desaparece de golpe, y la tarjeta que da la vuelta salta del frente al fondo.

**Pedido del usuario (12/12/2026):** en favoritos, «No deja cambiar manualmente, se debe esperar. Cambiar eso»; en
la cascada, «Falta agregar las animaciones a esta sección».

**Cambio:**

- Favoritos ya no avanza solo, como el carrusel del carrito: cambia cuando la persona lo pide. Esto reemplaza el
  avance cada 2,5 s y la pausa con el puntero de los cambios 3 y 17; se borra `useAutoplay`.
- Bajo lg se desliza con el dedo (o el gesto de dos dedos) hacia la siguiente o la anterior; desde lg el gesto sigue
  pasando de página del sitio. En todos los anchos, las flechas izquierda y derecha del teclado cambian de prenda y el
  foco sigue a la del centro. Cada cambio vale en el acto aunque la animación anterior no haya terminado.
- Cascada bajo lg: la tarjeta que da la vuelta se desvanece en su lugar y reaparece en el nuevo; la ventana de la
  colección entra y sale con un fundido y un leve zoom, y al cerrarla el foco vuelve en el acto a la tarjeta.
- Con «reducir movimiento» las tarjetas no se deslizan y los fundidos son instantáneos; el cambio manual funciona igual.

## 54. Exactitud del asistente: catálogo alineado con el Core API y evaluación offline (12/12/2026)

**Hoy:** el catálogo de consultas del ai-service no deja filtrar `ventas_periodo` ni `ganancia_periodo` por estilo o
tipo, aunque el Core API sí lo acepta, y `segmento` y `estado` son texto libre: el LLM escribe «en riesgo» o
«activa» y el Core API rechaza el plan. Las reservas, los filtros en plural («chaquetas») y las preguntas por una
prenda puntual no tienen regla en el prompt del plan. La respuesta a veces saluda, escribe «0BOB» cuando no hay
datos, y el proveedor Gemini lee solo la primera parte del texto, así que una respuesta partida llega cortada. El
set de evaluación solo cubre el plan del dataset sintético y no hay forma de medir la exactitud contra el LLM real.

**Pedido del usuario (12/12/2026):** «entrena al modelo ai en paralelo para las respuestas que te pedi y que mejore
su exactitud de respuesta» (las respuestas del cambio 48: tono natural y juvenil, bloqueos y montos «10bs»).

**Cambio:**

- Catálogo (`ai-service/app/assistant/catalog.py`): `ventas_periodo` y `ganancia_periodo` aceptan `estilo` y `tipo`
  como en el Core API; `segmento` y `estado` son valores cerrados, espejo de `CUSTOMER_SEGMENTS` y `ORDER_STATES` de
  `database/src/lib/constants.js`, así que el esquema JSON del plan se los ofrece al LLM y un valor fuera de la lista
  es `plan_invalido`.
- Prompt del plan: las reservas usan `pedidos_estado` sin `estado` (reserva = pedido pendiente o confirmado); se usan
  todos los filtros que la pregunta nombra, escritos tal como aparecen (el Core API los resuelve por slug); las tallas
  no son filtros y se dejan fuera sin quitar el estilo, la colección o el tipo que la pregunta nombra; una prenda
  puntual (una sola prenda, con su código VTZ- o señalada como «esta chaqueta»: si todavía está, su precio, condición
  o autenticidad) o cómo comprar devuelven consulta null. La regla nombraba antes «una prenda descrita para saber si
  sigue disponible» y mandaba a null las preguntas de stock por tipo, estilo y talla («¿Tienen gorras estilo Oversize
  en talla XS?»), que deben ir a `inventario_estado` con su tipo y su estilo (corregido el 13/12/2026).
- Prompt de la respuesta: nunca el código de moneda junto a un número, sin montos ni cifras en cero cuando `datos`
  trae `sin_datos`, y sin saludo tampoco al rechazar.
- Gemini: el texto de la respuesta une todas las partes y descarta las de razonamiento (`thought`).
- Evaluación offline `python -m experiments.evaluate_assistant` contra el LLM real, con el set nuevo
  `ai-service/tests/fixtures/assistant_accuracy.json` (32 preguntas de administración con sus planes aceptados y 15
  casos de respuesta) más las 20 preguntas y 10 inyecciones de `assistant_evaluation.json`. Mide el plan exacto
  (consulta y parámetros) y chequeos deterministas de la respuesta: montos «10bs» copiados de los datos, cifras que
  salen del contexto (o sumas de sus columnas y días del periodo), lista con total, sin saludo, tablas ni fuga de
  reglas, largo y emojis. Variables nuevas del ai-service: `EVALUATION_REPORT_DIR` (fuera del repo) y
  `EVALUATION_REQUESTS_PER_MINUTE` (10 por defecto, plan gratuito); usa solo claves LLM de dev o staging. La API no
  las lee.

**Riesgo:** el resultado del LLM varía entre corridas aun con temperature 0: el 12/12/2026, variantes chicas del
prompt del plan dieron entre 77 % y 92 % de plan exacto, sobre todo en las preguntas de stock con estilo y talla;
comparar siempre más de una corrida. El 13/12/2026, la frase que conserva estilo, colección y tipo junto a una talla
llevó las 12 preguntas de stock a plan exacto, pero «¿Cuántos pedidos pendientes tengo?» pasó a salir sin `estado`
(4 de 4 corridas; sin la frase, 1 de 4): `pedidos_estado` sin `estado` devuelve la fila de cada estado, así que el
dato sigue llegando a la respuesta. El plan gratuito de Gemini empieza a devolver 429 tras unas 450 llamadas
seguidas en el día: una corrida con errores del proveedor no sirve para comparar.

## 55. Ocho prendas por colección, las de los wireframes corregidos (15/12/2026)

**Hoy:** la página de cada colección (`/colecciones/:estilo` y `/catalogo/:estilo[/:coleccion]`) lista todas las
prendas de su estilo: Deportivos 15, Streetwear 10, Vintage 5 y Old Money 4. Una prenda pertenece a una sola colección
(`coleccion_id`), así que no puede aparecer en dos.

**Pedido del usuario (correcciones del 15/12/2026, N9):** «Todas las colecciones se cambiaron, pero faltan cambios en
los banners que aún no hacen. El cambio fue que ahora serán solo 8 prendas por colección», con los wireframes
`CORREGIDOS/03 · Colección Deportivos|Old Money|Streetwear|Vintage.svg` del 14/12/2026.

**Cambio:**

- Cada colección guarda en `prendas` los SKU que muestra su página. Las prendas se identificaron comparando la foto de
  cada tarjeta del wireframe con la primera foto de cada prenda; el nombre y el precio del wireframe no siempre
  coinciden con el inventario (abajo).

  | Colección | SKU |
  |---|---|
  | Deportivos | VTZ-0002, VTZ-0014, VTZ-0033, VTZ-0008, VTZ-0005, VTZ-0004, VTZ-0013, VTZ-0032 |
  | Old Money | VTZ-0018, VTZ-0029, VTZ-0030, VTZ-0031, VTZ-0016, VTZ-0015, VTZ-0020 |
  | Streetwear | VTZ-0022, VTZ-0012, VTZ-0021, VTZ-0009, VTZ-0025, VTZ-0023, VTZ-0004, VTZ-0020 |
  | Vintage | VTZ-0028, VTZ-0026, VTZ-0030, VTZ-0017, VTZ-0019, VTZ-0016, VTZ-0001, VTZ-0012 |

- Ninguna prenda se borra ni se mueve: `estilo_id` y `coleccion_id` no cambian, así que las que salen de la página
  siguen en el catálogo, en su chip de estilo, en el panel y en los reportes. Cinco prendas figuran en dos colecciones
  (VTZ-0004, VTZ-0012, VTZ-0016, VTZ-0020 y VTZ-0030), y Vintage y Old Money muestran prendas de otros estilos,
  incluidas VTZ-0019 y VTZ-0020 del estilo Y2K inactivo.
- `GET /api/productos?coleccion=` y el HTML para bots de `/catalogo/:estilo[/:coleccion]` listan los SKU de la
  colección; una colección con `prendas` vacía (la Y2K o una creada desde el panel) lista sus prendas asignadas, como
  antes. La página de un estilo filtra por sus colecciones y no por estilo; sin colecciones activas, por estilo. El
  frontend no tiene un límite de 8: el número sale de la lista. El mock (`frontend/src/mocks/handlers/catalog.js`) hace
  lo mismo con `seed/catalog.json`.
- `seed/catalog.json` trae la lista en cada colección y la migración `20261215120000-ocho-prendas-por-coleccion` la
  carga en las bases que ya tenían las colecciones. Solo llena una lista vacía; su `down` la vacía solo si sigue igual
  a la del seed.
- Banners: la foto que sale de los wireframes corregidos con el mismo recorte del cambio 38 es idéntica byte a byte a
  `frontend/public/assets/collections/*.webp`, y el gato, el título y el desenfoque no cambiaron. No hay banners que
  reemplazar ni nada que subir a Cloudinary.

**Observaciones para el cliente:**

- El wireframe de Old Money dibuja 8 prendas, pero la tercera, «Polo Ralph Lauren Mangalarga» (polo bordó de manga
  larga), no está en el inventario: sus fotos solo aparecen en `FOTOS/COLECIONES/Old Money (5)/img_polovino_chompas*`.
  Old Money muestra 7 hasta que el cliente la cargue desde el panel y se sume su SKU a la lista.
- Nombres y precios del wireframe que no coinciden con el inventario (se dejó el del inventario): «Nike Track Pant
  Azul» es el Track pant Adidas azul (VTZ-0005); el segundo «Nfl Jersey Azul» de Streetwear es el Jersey Champion azul
  (VTZ-0023, Bs 50, no 100); «Short Nike 90s» cuesta Bs 70, no 30 (VTZ-0014); «Polo Ralph Lauren 90s» es la Sudadera
  Polo Ralph Lauren azul (VTZ-0018, Bs 50, no 60); «Big pony 90s» cuesta Bs 115, no 70 (VTZ-0029); «Polo Jeans Cargo»
  cuesta Bs 40 (Old Money lo marca 100); «Fubu Solera 90s» cuesta Bs 45, no 100 (VTZ-0001). El «Nike 90s Solera» de
  Streetwear es la VTZ-0004 vista de espaldas.
- Las prendas vendidas siguen fuera del listado (RF-05). En dev y staging los pedidos sintéticos de
  `seed/orders.dev.json` dejan vendidas VTZ-0001, VTZ-0004, VTZ-0015, VTZ-0016, VTZ-0020, VTZ-0022, VTZ-0029 y
  VTZ-0032, así que ahí se ven Deportivos 6, Old Money 3, Streetwear 5 y Vintage 6; en producción, sin esos pedidos,
  se ven las listas completas.

## 56. Correcciones de la interfaz del 15/12/2026: carrito, catálogo, ficha y tipo Shorts (15/12/2026)

**Hoy:** el paso «Tus datos» pide «Teléfono» con una ayuda visible y termina en «Enviar pedido por WhatsApp» a todo el
ancho; el ticket de la revisión solo muestra el subtotal y «Confirmar Compra»; el rótulo negro del catálogo siempre
dice «Todo»; la ficha dice «En el carrito» atenuado; las recomendadas del carrito móvil no tienen indicador; la tarjeta
«Producto» usa 45 px de radio en todas las pantallas; Categorías lista «Shorts».

**Pedido del usuario (Correcciones.pdf, 15/12/2026), con los wireframes de `WIREFRAMES/CORREGIDOS` (14/12/2026):**
cambiar «Tus datos» y el resumen como el wireframe corregido; «Todo» debe cambiar al tipo de prenda elegido; borde de
2 px y nombre en DM Sans Regular 16 en las tarjetas; «Agregar» pasa a «Ya está en el carrito»; título de la ficha a
42; las prendas bajo el carrito móvil son un carrusel; quitar «Shorts» y «Categorías» a 36; la factura lista los
productos antes del subtotal con «Confirmar»; el cuadro «Producto» móvil con radio de 45 px del Figma.

**Cambio:**

- «Tus datos»: Nombre, Celular, casilla del aviso de privacidad y los botones centrados «Enviar pedido» (394 × 79)
  y «Volver al carrito» (391 × 76, borde de 3 px). La ayuda del celular queda para el lector de pantalla y el ejemplo
  `591 70000000` va como placeholder; la validación no cambia.
- Resumen del pedido: en los dos pasos lista cada prenda con su precio antes del subtotal; el botón dice «Confirmar».
- Catálogo: el rótulo negro dice el nombre del tipo elegido en Categorías y «Todo» sin filtro. La caja de Categorías
  móvil pasa de 35 a 36 px.
- Tarjeta de prenda desde lg: el trazo mide 2 px reales y el título 16 px reales (DM Sans regular), divididos por
  `--design-scale`; antes se dibujaban al 67 % como el resto de la página.
- Ficha: «Agregar» negro y, ya agregada, «Ya está en el carrito» blanco con borde de 3 px; el título pasa de 32 a 42
  px del wireframe desde lg.
- Carrito móvil: las recomendadas suman el indicador de tramos de «Nuestras Categorías» (`ProgressSteps`, ahora
  compartido); la tarjeta «Producto» bajo lg usa los 45 px del wireframe móvil de 892 px escalados al ancho de la
  ventana (`--radius-cart-mobile`), y 45 px desde lg.
- Datos: migración `20261215130000-quitar-filtro-shorts` pasa las prendas del tipo Shorts a Pantalones, quita sus
  predicciones del último entrenamiento y borra el tipo; el down lo recrea y devuelve las cuatro prendas del seed
  (`VTZ-0013` a `VTZ-0016`). El seed ya no tiene el tipo.

**Riesgo:** el down no recupera las predicciones de Shorts (las recalcula el próximo entrenamiento) ni devuelve a
Shorts las prendas que el panel haya cargado con ese tipo fuera del seed.

## 57. Hotfix de auditoría del 15/12/2026: errores controlados, publicaciones sociales y renovación de sesión (15/12/2026)

**Hoy:** si Cloudinary falla al borrar un documento, `DocumentoService.eliminar` llama a `AppError.badGateway`, que no
existe, y la API responde 500 en vez de 502; `taxonomiaController` tiene ramas con `AppError.validation` (tampoco
existe) que los esquemas Zod de las rutas ya hacen inalcanzables. Las rutas `/api/admin/social/publicaciones` guardan
`req.body` sin validar (el `PATCH` además sin `runValidators`) y `POST /api/admin/redes/perfiles` guarda cualquier URL
si el cuerpo trae `plataforma`. El panel no renueva el access token (15 min): pasado ese tiempo toda petición da 401.

**Pedido del usuario (auditoría, 15/12/2026):** corregir los tres puntos como hotfix, con pruebas.

**Cambio:**

- `AppError.badGateway` (502, `SERVICIO_EXTERNO_FALLO`); el borrado fallido de Cloudinary responde 502 y conserva el
  documento. Se quitan las ramas muertas de `AppError.validation`; los datos incompletos siguen dando 422 por Zod.
- `schemas/socialSchemas.js` valida crear, editar (parcial) y vincular publicaciones: plataforma del catálogo, enlaces
  https, IDs de prenda (hasta `MAX_PRODUCT_IDS_PER_REQUEST`, lista vacía desvincula). El servidor fija
  `origen: 'manual'` y descarta campos fuera del esquema; el `PATCH` corre los validadores del modelo. Un perfil nuevo
  toma la red, la URL y el usuario del enlace validado; sin usuario en el enlace ni en el cuerpo responde 422.
- `apiRequest` renueva la sesión una vez ante un 401 con access token (fuera de `/api/auth/`) y repite la petición;
  la renovación es una sola en vuelo (`refreshSession`, ahora en `apiClient` y reexportada por `authService`). Si
  falla, se propaga el 401 original.
- `editarEstiloSchema` y `editarColeccionSchema` ya no reponen valores por defecto (en zod 4 un default dentro de
  `.partial()` igual se aplica): un `PATCH` solo con el nombre conservaba mal la visibilidad y borraba la descripción.
  Los defaults los pone el modelo (la descripción nueva queda en `null`, como en el seed). El esquema de colecciones
  acepta `activa`, el campo real del modelo, en vez de `activo`, que se descartaba: el panel ya puede reactivarlas.

**Riesgo:** un perfil creado por API con un enlace sin usuario (`https://instagram.com/`) ya no recibe
`vintagitozzz` por defecto; el panel no crea perfiles, solo edita su enlace.

## 58. Avanzar el pedido de una prenda reservada desde Inventario (16/12/2026)

**Hoy:** el backend ya cambia el estado de un pedido (`PATCH /api/admin/pedidos/:codigo`, solo admin), pero el panel
no tiene cómo llamarlo: una prenda reservada no se puede marcar como vendida ni liberar desde la interfaz. Además, una
dirección `/admin/*` inexistente deja la página en blanco.

**Pedido del usuario (16/12/2026):** marcar una prenda como vendida desde el panel; botones en Inventario.

**Cambio:**

- `GET /api/admin/productos` trae, solo al admin, `pedido: { codigo_orden, estado_flujo, prendas }` de cada prenda con
  `reservado_orden`, con un populate acotado a esos campos (sin datos del cliente); `null` si el pedido ya no existe.
- En Inventario, una prenda reservada muestra «Pedido ORD-… · Estado» y los botones que permite el diagrama de
  estados: «Confirmar» (pendiente), «Marcar vendida» (confirmado → pagado) y «Cancelar pedido» (pendiente o
  confirmado). Cada acción pasa por el modal del panel, que avisa que afecta al pedido completo y cuántas prendas tiene.
  Un 409 se muestra en el modal y la lista se recarga. El curador no ve el pedido ni los botones.
- Una ruta `/admin/*` inexistente lleva al login sin sesión y al 404 con sesión.

**Riesgo:** «Entregado» sigue sin botón (la prenda ya figura agotada); si hace falta, se agrega al mapa de acciones.

## 59. Categoría y colección en Inventario, y estado manual de la prenda (16/12/2026)

**Hoy:** `GET /api/admin/productos` (como el listado público) devuelve `tipo_id`, `coleccion_id` y `estilo_id`
poblados con `{ _id, nombre, slug }`, pero el panel los trataba como ids: Inventario mostraba «—» en Categoría y
Colección, el selector de destacados de «Mi página» dejaba esas celdas vacías y editar una prenda reenviaba el objeto,
que el esquema rechaza con 422 «Elige una categoría». Los mocks devolvían ids planos y por eso las pruebas no lo
veían.

**Pedido del usuario (16/12/2026):** que el dueño cambie a mano el estado de la prenda con una lista cuando la vende
fuera de la web.

**Cambio:**

- Inventario y el selector de destacados leen el nombre de la referencia poblada; el formulario de edición toma su
  `_id`. Se borra `nameById`, que ya no tiene uso. Los mocks del listado público y del panel devuelven la forma real.
- La columna Estado de Inventario es, para el admin, una lista con Disponible y Agotado. Pasar a Agotado registra
  en una transacción un pedido `pagado` de origen `manual` (nuevo valor de `ORDER_ORIGINS`), sin cliente, con el
  precio y el costo de la prenda: lo cuentan finanzas, el dashboard y la predicción, que leen pedidos vendidos.
  Volver a Disponible cancela solo ese pedido (queda en el historial); una prenda vendida por un pedido web responde
  409 y la lista no la ofrece. Endpoint `PATCH /api/admin/productos/:id/estado` (solo admin; 422 si pide
  `reservada`). Ambos cambios piden confirmación en el modal de siempre («Confirmar» / «Volver»).
- La prenda reservada con pedido sigue con las acciones del pedido (entrada 58); el curador ve la etiqueta. Una reserva
  vencida cuenta como disponible y se puede vender a mano. No se exige que la prenda esté publicada: la venta fuera
  de la web no pasa por el catálogo.
- `listarAdmin` marca `venta_manual` en las prendas vendidas que se pueden deshacer (solo para el admin).
- Migración `20261216120000-origen-manual-en-pedidos`: agrega `manual` al enum de `origen` en el validador de
  `orders` y crea el índice parcial `manual_sale_by_product` (`items.product_id`, solo pedidos manuales).

**Riesgo:** el down de la migración quita `manual` del validador; los pedidos manuales que ya existan quedan fuera
del esquema (la validación es `moderate`, así que solo falla al editarlos). En los movimientos de finanzas la venta
manual aparece con categoría `manual`.

## 60. La columna Estado es el único control de la prenda (16/12/2026)

**Hoy:** la lista Disponible/Agotado (entrada 59) solo aparecía en prendas disponibles o vendidas a mano. Una prenda
vendida por un pedido web se veía «Agotado» sin forma de devolverla, y la reservada tenía botones aparte (entrada 58).

**Pedido del usuario (16/12/2026):** «Estado en esa sección tiene que realizarse el cambio»: la columna Estado es
siempre el control del admin.

**Cambio:**

- Para el admin, cada fila tiene un único `<select>` con Disponible y Agotado; si la prenda está reservada, «Reservada»
  aparece como valor actual no elegible. Se quitan los botones de pedido de la entrada 58, `orderActions.js`, el mock
  de `PATCH /api/admin/pedidos` que solo usaban ellos y el campo `venta_manual` del listado. El curador ve la etiqueta.
- `PATCH /api/admin/productos/:id/estado` decide según el origen, en una transacción:
  - Disponible → Agotado: venta manual, como en la entrada 59.
  - Agotado → Disponible: si la venta es manual se anula como antes; si es de un pedido web (`pagado` o `entregado`)
    es una devolución. `ORDER_TRANSITIONS` no cambia: es una operación explícita del servicio, condicionada al estado
    previo del pedido y de la prenda. La prenda vuelve a `disponible` con `fecha_venta` en `null`.
  - Reservada → Agotado: el pedido pasa a `pagado` (por `confirmado` si estaba `pendiente`) con `PedidoService`.
    Reservada → Disponible: el pedido se cancela y libera sus prendas.
- **Devolución de un pedido web con varias prendas:** se devuelve solo la prenda elegida. El pedido conserva su estado,
  saca ese ítem (`$pull`) y baja `total` en su `precio_unitario`, porque finanzas suma los ítems y el dashboard suma
  `total`. Con una sola prenda el pedido pasa a `cancelado`. En ambos casos `historial_estados` suma una entrada con
  el actor y `motivo: 'devolucion'` (`ORDER_RETURN_REASON`). Cancelar el pedido entero habría devuelto prendas que el
  cliente se queda.
- El cuerpo lleva `estado_actual`, el estado que vio el admin. Si la prenda ya no está así (otro admin la cambió, se
  cobró el pedido o venció la reserva), responde 409 y el panel muestra el mensaje y recarga la fila. Evita que un
  «Disponible» pensado para cancelar una reserva se vuelva una devolución tras un cobro concurrente.
- El modal dice el efecto en Finanzas y, en una prenda reservada, que afecta al pedido completo y cuántas prendas lleva.
  El select queda deshabilitado mientras el modal está abierto y la petición vuela; «Volver» no manda nada.
- Sin migración: el validador `$jsonSchema` de `orders` solo cubre campos de primer nivel y `motivo` vive dentro de
  `historial_estados`; el modelo lo declara.

**Riesgo:** la búsqueda del pedido web vendido de la prenda no usa el índice parcial `manual_sale_by_product` (solo
cubre pedidos manuales) y recorre `orders`; es una acción manual y poco frecuente del admin. Un pedido devuelto en
parte sigue `entregado`/`pagado` con menos ítems; el detalle del pedido no muestra la prenda devuelta, solo el
historial.

## 61. Orden de Inventario: reservadas, disponibles y agotadas (16/12/2026)

**Hoy:** `GET /api/admin/productos` ordenaba solo por `_id` descendente y mezclaba los estados.

**Pedido del usuario (16/12/2026):** las prendas que alguien tiene reservadas van primero y después las disponibles.

**Cambio:**

- El listado del panel recorre tres grupos: reservas vigentes, disponibles (con las reservas vencidas, que ya se ven
  así) y agotadas. Dentro de cada uno sigue `_id` descendente. Vale para el admin y el curador, con `q` y `tipo`.
- `siguiente_cursor` pasa a ser `<hora de la primera página>_<grupo>_<_id>`; el panel lo reenvía sin leerlo. Los grupos
  se calculan con esa hora en todas las páginas: una reserva que vence entre páginas no se repite ni se pierde, y su
  etiqueta muestra el estado real. Un cursor con otro formato vuelve a la primera página.
- `total` cuenta todas las prendas del filtro en cada página; antes contaba solo las que quedaban tras el cursor.

**Riesgo:** si una prenda cambia de estado de verdad (se reserva o se vende) mientras alguien pagina, puede repetirse o
faltar hasta recargar. El carrito vive en el navegador del cliente: el panel solo conoce la prenda cuando hay reserva.

## 62. El control de Estado usa el desplegable del panel (16/12/2026)

**Hoy:** la columna Estado del admin era un `<select>` nativo (cambio 60), con la lista del navegador.

**Pedido del usuario (16/12/2026):** que el control tenga el estilo de VintagitoZZZ.

**Cambio:**

- Estado usa `inventory/Dropdown.jsx`, el mismo de «Categoría» y del formulario de prenda. El botón muestra el estado
  actual y se anuncia «Estado de {título}: {estado}». La lista trae solo Disponible y Agotado: «Reservada» se ve en el
  botón y no se puede elegir. El curador sigue viendo la etiqueta.
- `Dropdown` suma `disabled` y `floating`. Con `floating` la lista se ancla al botón con CSS y sale del contenedor con
  scroll de la tabla, que la recortaba; se abre hacia arriba si abajo no cabe. Los demás usos no cambian.
- El control se deshabilita solo mientras vuela la petición. Antes también con el modal abierto, y el navegador perdía
  el foco: «Volver» no lo devolvía al control.
- En la tabla del admin, Estado pasa de 124 a 154 de 1112, a costa de Producto (226) y Acciones (100).

**Riesgo:** un navegador sin anclaje CSS abre la lista siempre hacia abajo.
