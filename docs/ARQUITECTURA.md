# Arquitectura

Implementa las capas de interfaz, Core API y datos del TRD v1.4 (§2). Las decisiones de arquitectura
D-01 a D-08 y los contratos de API viven en el TRD; este documento explica cómo se reflejan en el
código. El monorepo tiene tres workspaces de npm: `frontend`, `backend` (Core API) y `database` (capa
de datos, ver [`BASE_DE_DATOS.md`](BASE_DE_DATOS.md)).

## Frontend

### Estructura (`frontend/src/`)

```
components/ui/        Button, Badge, Modal, AsyncStatus, Icon, ResponsiveImage
components/layout/    Navbar, Footer, PublicLayout, NotFound
features/landing/     LandingPage (Hero, StyleGrid, FeaturedGrid, SocialSection), AboutPage
features/catalog/     CatalogPage, CollectionPage, PageBanner, Chip, ProductBrowser, ProductGrid,
                      ProductCard, ProductModal, ConditionMeter
features/checkout/    CartPage (CartSummary, CheckoutForm, WhatsAppOrderButton)
features/admin/       AdminRoutes, shell/ (AdminLayout, sections, RequireRole, ProfileMenu),
                      auth/, dashboard/, inventory/ (ProductForm, ForecastView),
                      finance/ (OrdersInbox, ReportsView, DocumentsLibrary),
                      assistant/ (AssistantChat), social/ (SocialEditor), site-editor/ (SiteEditor)
services/             apiClient, productService, orderService, siteService, authService, adminService
hooks/  context/      useCart, useAsync, useScrollToHash, CartContext, SiteContext, AuthContext
lib/                  env, money, analytics, chatHistory
utils/cloudinary.js   URLs de transformación f_auto,q_auto,w_<ancho> desde el public_id (TRD v1.4 §2)
mocks/                MSW: db.js sobre seed/, handlers por dominio
```

### Datos y configuración (cero valores fijos)

- **Todo dato de negocio sale del API**: prendas, estilos, colecciones, tipos, precios, textos de la
  landing, perfiles sociales, marcas del carrusel, KPI y reportes.
- **`seed/`** (raíz del monorepo) alimenta el mock en desarrollo y pruebas, y `npm run db:seed`
  (`database/`) lo carga en las bases de dev y staging. `catalog.json` y `site.json` salen del inventario y de los assets
  reales del cliente; `orders.dev.json`, `users.dev.json` y `costs.dev.json` (precio de compra por SKU) son
  **sintéticos** y nunca van a producción.
- **Configuración por entorno** en variables `VITE_*` (`frontend/.env.example`).
- **Imágenes (TRD v1.4 §2 y 4.7, D-09)**: MongoDB guarda solo el `public_id` relativo
  (`products/fubu_solera1`); `utils/cloudinary.js` arma la URL del CDN con
  `VITE_CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_FOLDER` (`vintagitozzz/dev`, `/staging`, `/prod`),
  con `f_auto,q_auto` y srcset `w_400`, `w_800`, `w_1200`.
- **Documentos privados**: viven en Cloudinary con `type: authenticated`; el panel nunca arma su URL,
  pide `GET /api/admin/documentos/:id` y abre la URL firmada de 5 minutos que devuelve el servidor.
- **Arranque en frío**: el plan gratuito de Render tarda en despertar; `apiClient` usa
  `VITE_API_TIMEOUT_MS` holgado y cada pantalla muestra un estado de carga claro (TRD v1.4 §7).

### Mock del API (MSW)

Con `VITE_API_MOCK=true` el navegador responde con `src/mocks/` siguiendo los contratos del TRD §4,
incluidas las reglas de negocio que el frontend necesita probar: reserva todo o nada con 409,
`Idempotency-Key`, total calculado en el servidor, enlace `wa.me` sin datos personales, bloqueo de
acceso tras 5 intentos, rutas públicas sin `costo`. Para usar el Core API se cambian
`VITE_API_MOCK=false` y `VITE_API_URL`.

### Endpoints que piden los wireframes y no están en el TRD v1.4

Los wireframes del panel incluyen pantallas que el TRD no lista. Su contrato completo está en
`docs/api/openapi-panel-adicional.yaml` (OpenAPI 3.1); el frontend y el mock ya lo usan:

| Pantalla | Endpoint propuesto | Core API |
|---|---|---|
| Olvidaste tu contraseña / Código / Cambia tu contraseña | `POST /api/auth/recuperar`, `POST /api/auth/recuperar/verificar`, `POST /api/auth/recuperar/cambiar` | Implementado |
| Perfil del administrador (nombre, correo, contraseña) | `PATCH /api/auth/perfil` | Implementado |
| Inicio del panel, 3 KPI del RF-27 | `GET /api/admin/dashboard` | Implementado |
| Finanzas del panel, KPI, serie y detalle | `GET /api/admin/reportes/finanzas` | Implementado |
| Comprobantes y gastos | `POST /api/admin/documentos` | Implementado; archivo `archivo`, monto y categoría juntos o ninguno |
| Mi página: carrusel de marcas, destacados y colecciones de portada | `GET` y `PATCH /api/admin/sitio`, `PUT /api/admin/sitio/imagenes/:bloque` | Implementado |
| Inventario: subir fotos de una prenda | `POST /api/admin/productos/imagenes` | Implementado |

## Core API (`backend/`)

Express 5 en ESM (`@vintagitozzz/backend`), Node 26 o superior. No abre su propia conexión ni declara
modelos: importa `connect`, `ping` y los modelos de `@vintagitozzz/database`.

### Estructura (`backend/src/`)

```
server.js          Conecta a la base, programa los jobs, escucha en PORT y cierra con SIGTERM y SIGINT
app.js             Cadena de middlewares y rutas; se importa también desde las pruebas
config/            env.js (única lectura de process.env, validada con Zod), logger.js (Pino), cloudinary.js
routes/            index.js (/health), authRoutes, publicRoutes, adminRoutes
controllers/       Un controlador por dominio; traducen HTTP a llamadas de servicio
services/          Lógica de negocio; AuthService y PasswordRecoveryService, ProductoService, ReservaService...
schemas/           Esquemas Zod de las entradas de cada ruta
middlewares/       auth, rateLimit, validate, upload, requestContext, errorHandler
jobs/              Tareas de node-cron
utils/             AppError, jwt, passwordPolicy, magicBytes, verifyHashOrDecoy, time
test/              Vitest y Supertest
```

### Configuración

`config/env.js` valida `process.env` con Zod al importarse y congela el resultado. Si falta una
variable, un secreto es corto o la combinación es incoherente (`COOKIE_SAME_SITE=none` sin
`COOKIE_SECURE=true`, IA activa sin `IA_SERVICE_URL`), el proceso no arranca y el error lista cada
campo. Los datos del negocio y los secretos no tienen valor por defecto. Las variables y su uso están
en el README y en `backend/.env.example`; ESLint prohíbe leer `process.env` fuera de `env.js`.
`node --env-file-if-exists=.env` carga `backend/.env` en `start` y `dev`.

### Cadena de la petición

`requestContext` (id de petición en `X-Request-Id` y log al terminar), `helmet`, `cors` con la lista
`CORS_ORIGINS` y credenciales (un origen no listado recibe `403 ORIGEN_NO_PERMITIDO`), JSON de hasta 1 MB,
`cookie-parser`, `rejectNoSqlOperators` sobre `/api` (rechaza claves que empiezan con `$`), las rutas, un
`404` con el formato del contrato y `errorHandler`. Los errores salen como
`{ error: { codigo, mensaje, detalles } }`; los de Zod y Mongoose dan `422`, y lo no reconocido,
`500 ERROR_INTERNO` sin detalles. El log redacta `Authorization`, cookies, contraseñas, nombre y teléfono.

### Autenticación y permisos

- **Access token**: JWT HS256 con el algoritmo fijado en la verificación y vigencia `JWT_ACCESS_TTL`;
  viaja como `Authorization: Bearer`. `authenticate` deja `req.user = { id, rol }` y `authorize` filtra
  por rol (`admin`, `curador`). Todo `/api/admin` exige sesión.
- **Refresh token**: 32 bytes aleatorios en una cookie HttpOnly con `path=/api/auth`; la base guarda
  solo su SHA-256 (`refresh_tokens`). Cada `POST /api/auth/refresh` revoca el token presentado y emite
  uno nuevo. Si llega uno ya rotado, se cierran todas las sesiones del usuario, salvo que haya pasado
  menos de `REFRESH_REUSE_GRACE_MS` desde la rotación (dos pestañas o el efecto doble de React con la
  misma cookie): entonces solo se rechaza esa petición. Un token revocado por logout o por cambio de
  contraseña no tiene reemplazo y también solo se rechaza.
- **Acceso al panel**: `POST /api/auth/login` verifica el hash con argon2id aunque el correo no exista
  (`verifyHashOrDecoy`), para que el tiempo no revele cuentas. Se bloquea 15 minutos tras 5 intentos
  fallidos por IP y correo (`LOGIN_MAX_INTENTOS`, `LOGIN_BLOQUEO_MIN`); `/api/auth/*` tiene además su límite.
- **Recuperar la contraseña**: `POST /api/auth/recuperar` responde `202` exista o no el correo y envía
  un código de 6 dígitos por Brevo; la base guarda su hash. `verificar` descuenta el intento antes de
  comparar y, con un código correcto, entrega un `reset_token` JWT de un solo uso; `cambiar` lo canjea,
  guarda la contraseña nueva y revoca todos los refresh tokens.
- **Perfil**: `PATCH /api/auth/perfil` cambia nombre, correo o contraseña. Cambiar correo o contraseña
  exige `password_actual`. Con contraseña nueva se cierran las demás sesiones y la respuesta renueva la
  cookie de la sesión que hizo el cambio.
- **Contraseñas**: la regla (`MIN_PASSWORD_LENGTH`, 12, con una mayúscula y una minúscula) vive solo en
  `database/src/lib/passwordPolicy.js`. El Core API la importa de `@vintagitozzz/database` (`422 CLAVE_DEBIL`)
  y el panel de `@vintagitozzz/database/password-policy`, un módulo sin dependencias.

### Archivos y jobs

- Las subidas usan `multer` en memoria con tope por tipo (`UPLOAD_MAX_MB` para fotos, `DOCS_MAX_MB`
  para documentos y CSV) y verifican el tipo real por sus magic bytes; el nombre original se descarta
  por un UUID. Los documentos privados se suben como `authenticated`.
- `node-cron` programa liberar reservas vencidas y publicar prendas programadas (cada minuto),
  recalcular segmentos de clientes (3:00) y, solo con `INSTAGRAM_ACCESS_TOKEN`, sincronizar Instagram
  (cada hora) y renovar su token (domingo 2:00). Una corrida que tarda más que su intervalo se salta la
  siguiente, y un fallo se registra sin tumbar el proceso.
- Con SIGTERM o SIGINT el servidor detiene los jobs, cierra el puerto y desconecta la base; si no
  termina en 10 s, sale con error.

### Pruebas

`npm run test --workspace backend` corre Vitest con Supertest sobre un replica set en memoria
(`mongodb-memory-server`), con variables sintéticas de `test/setupEnv.js`. Cubren la configuración,
el manejador de errores, el acceso, la rotación del refresh token, la recuperación, el perfil, los
pedidos y los esquemas de dominio. La integración continua corre lint y pruebas en el job `backend`.

### Pendientes del Core API

Todos los endpoints del catálogo, taxonomías, sitio, redes, eventos, pedidos, reservas, finanzas, reportes, dashboard y asistente han sido completados y probados según los contratos del frontend y OpenAPI. Las brechas de integridad de datos y concurrencia (#52) han sido cerradas y verificadas con pruebas automatizadas.

| Pendiente | Detalle |
|---|---|
| Ninguno | Todos los endpoints y salvaguardas de integridad del Core API están implementados y verificados con pruebas automatizadas |

### Salvaguardas de integridad y concurrencia (Issue #52)

- **Ciclo de vida de pedidos**: Las transiciones de estado (`cambiarEstado`) y extensiones de reserva (`extender`) se ejecutan dentro de transacciones de MongoDB. Antes de confirmar o pagar, se comprueba estrictamente que cada prenda mantenga `reservado_orden: orden._id`, evitando que órdenes antiguas modifiquen nuevas reservas. Las transiciones registran `historial_estados` y aplican concurrencia optimista contra cambios simultáneos.
- **Idempotencia bajo concurrencia**: Si dos peticiones simultáneas con la misma `Idempotency-Key` compiten, la segunda recupera la orden generada y responde 200 con el mismo recurso. Si una clave existente es reutilizada con datos distintos, se rechaza con 409 (`IDEMPOTENCIA_CONFLICTO`) sin crear órdenes duplicadas.
- **Reportes precisos**: `dias_hasta_venta` calcula la mediana estadística (`mediana_dias`) en lugar del promedio y admite los filtros de estilo, colección y tipo. `sell_through` contabiliza únicamente prendas con `estado_publicacion: 'publicada'` (excluyendo borradores y programadas).
- **Validación Zod y asignación masiva**: Rutas administrativas incorporan validación Zod en body y query. En creación y edición de productos se aplica una lista blanca estricta de campos editables, protegiendo `costo` (solo editable por admin) y campos de stock/SKU.
- **Cloudinary y eliminación segura**: Las imágenes procesan la eliminación de metadatos EXIF (segmentos APP1 de JPEG) y se envían con `strip_profile`. En `DocumentoService.eliminar`, si Cloudinary falla, el registro local en MongoDB se preserva para reintentos y se propaga el error (502).
- **Confiabilidad de Jobs y Microservicio de IA**: Se implementó bloqueo distribuido en `job_locks` en MongoDB para evitar corridas simultáneas entre réplicas. Al iniciar el servidor se ejecutan de inmediato las revisiones de reservas expiradas y publicaciones programadas para mitigar suspensiones en Render Free. Para `ai-service`, se documenta su condición de microservicio externo (FastAPI gestionado en repositorio separado), incorporando health check `verificarSalud()` y degradación elegante con HTTP 503 ante indisponibilidad.

## Despliegue (TRD v1.4 §8, costo $0)

| Entorno | Frontend | Core API y servicio de IA | Datos y medios |
|---|---|---|---|
| Desarrollo | Vite en :5173 (mock MSW o Core API local) | Express :4000, FastAPI :8000 | Atlas M0 `vintagitozzz_dev` + Cloudinary `vintagitozzz/dev` |
| Pruebas (staging) | Vercel, promoción desde `dev` (vistas previas) | Render Free | Atlas M0 `vintagitozzz_staging` + Cloudinary `vintagitozzz/staging` |
| Producción | Vercel, rama `main` | Render Free | Atlas M0 `vintagitozzz_prod` (no creada todavía) + Cloudinary `vintagitozzz/prod` |

El repositorio cubre los tres entornos, pero el trabajo diario se hace en desarrollo y staging:
`dev` (entorno `dev` de GitHub) es la rama de integración donde entran los pull requests;
staging (entorno `Staging`) recibe lo que se promueve desde `dev`. Producción (`main` y el despliegue de producción en Vercel y Render) se toca **solo con permiso explícito del responsable
del proyecto** para cada publicación; ningún cambio llega a `main` sin esa autorización.
Con ese permiso, la base de producción se arranca con `ALLOW_PRODUCTION_DB` igual a `MONGODB_DB` en
`db:migrate`, `db:admin:create` y `db:seed`, que en producción carga solo el catálogo y el sitio ([`BASE_DE_DATOS.md`](BASE_DE_DATOS.md#entornos-dev-y-staging-producción-con-permiso)).

La capa de datos (`database/`: modelos, migraciones, índices y seed en Atlas; el Core API ya no trae sus propios scripts de seed ni de migración) se describe en
[`BASE_DE_DATOS.md`](BASE_DE_DATOS.md); su avance y pendientes, en [`AVANCE_BASE_DE_DATOS.md`](AVANCE_BASE_DE_DATOS.md).

## Seguridad en el frontend (TRD §5)

- Access token solo en memoria; refresh en cookie HttpOnly (`credentials: 'include'`).
- El carrito guarda solo IDs y fechas en `localStorage`.
- El historial del Chat IA (`lib/chatHistory.js`) trae cifras que solo ve el administrador: se guarda en
  `localStorage` con una clave por usuario y se borra al cerrar sesión o cuando entra otro usuario.
- Los permisos por sección (`features/admin/shell/sections.js`) son solo de interfaz; el servidor
  los repite en cada ruta.
- Los eventos propios (`POST /api/eventos`) van sin cookies, sin token y sin identificadores del
  visitante. GA4 se carga solo después de «Aceptar» en el aviso de cookies y solo si el entorno define
  `VITE_GA4_MEASUREMENT_ID` (`docs/CAMBIOS_PRD_TRD.md`, cambio 30).
- `lib/analytics.js` es el único módulo que habla con GA4. Al cargar `gtag.js` declara Consent Mode v2
  (`ad_storage`, `ad_user_data`, `ad_personalization` y `analytics_storage` denegados por defecto) y
  concede solo `analytics_storage`, porque la tienda no usa publicidad. Pide el `client_id` con
  `gtag('get', …, 'client_id')` y lo guarda en `localStorage` (`vtz-ga-client-id`). `orderAttribution()`
  lo agrega a `POST /api/pedidos` como `ga_client_id` solo con el aviso aceptado, junto con las
  `utm_source`, `utm_medium` y `utm_campaign` de la entrada, que se guardan en `sessionStorage`
  (`vtz-utm`) y se recortan al tope del Core API.
- `track(name, { product | products, listName, position })` manda cada evento del PRD por dos vías:
  a GA4, con los parámetros ecommerce recomendados (`currency` de `VITE_CURRENCY_CODE`, `value`,
  `items` con `item_id` (el SKU, igual que el `purchase` del Core API), `item_name`, `price`,
  `item_list_name` e `index`, y `campaign_source`, `campaign_medium` y `campaign_name`), y a
  `POST /api/eventos`, solo con los campos que guarda el Core API (`tipo`, `product_id` y `utm`).
  Sin almacenamiento (cookies bloqueadas) GA4 queda apagado y la tienda sigue funcionando.

| Evento | Dónde se dispara | Prendas |
|---|---|---|
| `view_item_list` | Grilla del catálogo y de cada colección (cada página), carrusel de destacados | Las de la página o del carrusel |
| `select_item` | Tarjeta de la grilla y prenda central del carrusel | La elegida, con lista y posición |
| `view_item` | Ficha de la prenda | La de la ficha |
| `add_to_cart` | Ícono del carrito en la tarjeta o «Agregar» en la ficha | La agregada |
| `begin_checkout` | Primer envío del pedido con ese contenido del carrito | Las del carrito |
