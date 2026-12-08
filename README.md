# VintagitoZZZ

Tienda en línea de prendas vintage de segunda mano. Cada prenda es única (una unidad por SKU): el
visitante arma un carrito sin crear cuenta y confirma el pedido por WhatsApp; el equipo administra
inventario, pedidos, finanzas, redes y la portada desde un panel con roles.

Este repositorio es un monorepo con el **frontend**, la **capa de datos** (MongoDB Atlas) y el
**Core API** (Express 5) descritos en el TRD v1.4 y el PRD v1.4 del proyecto, junto con los datos
semilla, los scripts de medios y el contrato de los endpoints que el panel necesita. El Core API
cubre una parte del contrato; lo que falta está en [Estado del Core API](#estado-del-core-api).

[![CI](https://github.com/Utmostbrian/VintagitoZZZ/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Utmostbrian/VintagitoZZZ/actions/workflows/ci.yml)

## Contenido

- [Qué incluye](#qué-incluye)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Variables de entorno](#variables-de-entorno)
- [Scripts](#scripts)
- [Estado del Core API](#estado-del-core-api)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Datos semilla y mock del API](#datos-semilla-y-mock-del-api)
- [Imágenes en Cloudinary](#imágenes-en-cloudinary)
- [Pruebas e integración continua](#pruebas-e-integración-continua)
- [Entornos y despliegue](#entornos-y-despliegue)
- [Contribuir](#contribuir)
- [Documentación](#documentación)
- [Créditos y licencias](#créditos-y-licencias)

## Qué incluye

**Tienda pública**

| Ruta | Pantalla |
|---|---|
| `/` | Portada: foto principal, franja de marcas, categorías, colecciones, destacados y redes |
| `/catalogo` | Catálogo con categorías y estilos; ficha de la prenda en ventana emergente (`?prenda=<slug>`) |
| `/colecciones/:slug` | Colección de un estilo; se abre desde «Nuestras Colecciones» de la portada (deportivos, old money, streetwear, vintage, y2k) |
| `/carrito` | Carrito, datos de contacto y confirmación del pedido por WhatsApp |
| `/nosotros` | ¿Quiénes Somos? |

**Panel administrativo** (`/admin`, carga diferida)

| Sección | Rol | Contenido |
|---|---|---|
| Acceso | — | Inicio de sesión, recuperar contraseña con código, perfil |
| Inicio | Administrador | Indicadores del negocio |
| Mi página | Administrador | Portada, marcas, destacados y colecciones visibles |
| Chat IA | Administrador | Asistente con consultas cerradas sobre ventas e inventario |
| Inventario | Administrador, curador | Prendas, estilos, colecciones, tipos, fotos y pronóstico |
| Finanzas | Administrador | Pedidos, clientes, reportes, importación CSV y documentos privados |
| Redes sociales | Administrador | Perfiles y publicaciones que se muestran en la portada |

Reglas de negocio que el frontend respeta y el mock reproduce:

- La reserva del pedido es todo o nada: si alguna prenda ya no está disponible, el servidor
  responde `409` y el carrito la retira avisando cuál fue.
- Cada pedido viaja con `Idempotency-Key` y el total lo calcula el servidor.
- El enlace `wa.me` no lleva datos personales del cliente.
- El acceso al panel se bloquea 15 minutos tras 5 intentos fallidos.
- El carrito guarda solo IDs y fechas en `localStorage`; el token de acceso vive en memoria.
- Los eventos propios (`POST /api/eventos`) van sin cookies, sin token y sin identificadores del
  visitante. GA4 se carga solo después de «Aceptar» en el aviso de cookies y solo si el entorno define
  `VITE_GA4_MEASUREMENT_ID` (`docs/CAMBIOS_PRD_TRD.md`, cambio 30), con Consent Mode v2: publicidad
  siempre denegada y solo `analytics_storage` concedido. Con el aviso aceptado, el pedido lleva el
  `client_id` de GA4 para que el Core API mande la compra (`purchase`).

## Stack

| Capa | Herramienta |
|---|---|
| Interfaz | React 19.3, React Router 7, Tailwind CSS 4 (`@theme`) |
| Build | Vite 8, monorepo con workspaces de npm (`frontend`, `database`, `backend`) |
| Mock del API | MSW 2 sobre los datos de `seed/` |
| Core API | Express 5 (ESM), Zod 4 para validar entradas y configuración, JWT HS256, Pino, node-cron, Multer |
| Base de datos | MongoDB Atlas M0, Mongoose 9, migrate-mongo, argon2id |
| Pruebas | Vitest 5, Testing Library, jsdom, Supertest, mongodb-memory-server |
| Calidad | ESLint 9: `jsx-a11y` y `react-hooks` en el frontend; configuración flat con `@stylistic` en el Core API |
| Medios | Cloudinary (`f_auto,q_auto`, srcset de 400, 800 y 1200 px) |
| Despliegue | Vercel (frontend); el Core API y el servicio de IA viven en Render, la base en MongoDB Atlas |

## Requisitos

- Node.js 26 o superior (`engines` de los `package.json`; `.nvmrc` fija 26) y npm 11.
- MongoDB para correr el Core API: el cluster Atlas de dev (credenciales por canal privado, ver
  [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md)) o una instancia local como replica set, porque la
  reserva de un pedido usa transacciones.
- Para administrar la base: `mongosh` y MongoDB Database Tools; Atlas CLI para el cluster.
- Para subir medios: [CLI de Cloudinary](https://cloudinary.com/documentation/cloudinary_cli) (`cld`) y `jq`.
- Para reimportar los recursos del equipo de diseño: ImageMagick 7, `unzip` y Python con `fonttools` y `brotli`.

## Instalación

Todo se instala una sola vez desde la raíz: `npm ci` resuelve los tres workspaces.

```bash
git clone https://github.com/Utmostbrian/VintagitoZZZ.git
cd VintagitoZZZ
nvm use
npm ci
```

### Frontend con el mock

```bash
cp frontend/.env.example frontend/.env.development.local   # completar los valores
npm run dev                                                # http://localhost:5173
```

Con `VITE_API_MOCK=true` la aplicación funciona completa sin backend: el mock responde con los
datos de `seed/`. Las credenciales del panel en desarrollo son los usuarios sintéticos de
`seed/users.dev.json` con la contraseña que se defina en `VITE_MOCK_ADMIN_PASSWORD`.

### MongoDB local

Alternativa al cluster de Atlas. Las transacciones exigen un replica set, aunque sea de un nodo:

```bash
mongod --dbpath <carpeta_de_datos> --replSet rs0
mongosh --eval 'rs.initiate()'
```

Con eso, `MONGODB_URI` es `mongodb://127.0.0.1:27017/?replicaSet=rs0`. Las pruebas no lo necesitan:
levantan su propio replica set en memoria.

### Base de datos

Las migraciones, el seed y el primer administrador viven en `database/` y leen `database/.env`
(`MONGODB_URI`, `MONGODB_DB` y las variables de [`database/.env.example`](database/.env.example)). Los scripts
rechazan cualquier base de producción; `migrate`, `seed` y `admin:create` la aceptan solo con
`ALLOW_PRODUCTION_DB` igual a `MONGODB_DB`, pasado en línea en el comando (los datos sintéticos nunca:
[`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md#entornos-dev-y-staging-producción-con-permiso)).

```bash
cp database/.env.example database/.env   # completar los valores
npm run db:migrate                       # colecciones, índices y taxonomías
npm run db:seed                          # prendas, pedidos y usuarios sintéticos de seed/
npm run db:admin:create                  # primer administrador del panel
npm run db:indexes:check                 # el catálogo usa índices
```

El orden y el uso con staging (`DB_ENV_FILE`) están en [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md).
El Core API ya no trae scripts de seed ni de migración propios.

### Core API

```bash
cp backend/.env.example backend/.env    # completar los valores vacíos
npm run dev --workspace backend         # http://localhost:4000, GET /health responde el estado
```

`MONGODB_URI` y `MONGODB_DB` del Core API deben apuntar a la misma base que migraste. El servidor
valida su configuración con Zod al arrancar y no inicia si falta una variable o un secreto (la
plantilla sin completar tampoco arranca). `npm run start --workspace backend` lo corre sin `--watch`.
Para usarlo desde el frontend: `VITE_API_MOCK=false` y `VITE_API_URL=http://localhost:4000` (en local los dos
viven en `localhost`, el mismo sitio para las cookies).

## Variables de entorno

Cada paquete tiene su plantilla con la explicación de cada variable: `frontend/.env.example`,
`backend/.env.example` y `database/.env.example`. Nunca se versionan valores reales: cada entorno las
define en su `.env.*.local` o `.env`, en la configuración de Vercel (frontend) o en la de Render (Core
API). En el Core API solo `backend/src/config/env.js` lee `process.env`, y ESLint lo verifica.

**Frontend**

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL base del Core API en el navegador. En Vercel queda sin definir: el navegador usa el mismo origen y `/api/*` llega al Core API por `vercel.ts` |
| `VITE_SITE_URL` | URL pública del sitio, sin `/` final: base de las URL canónicas, Open Graph, JSON-LD y `robots.txt` |
| `VITE_API_TIMEOUT_MS` | Tiempo máximo por petición; holgado por el arranque en frío de Render |
| `VITE_API_MOCK` | `true` usa el mock de MSW |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_FOLDER` | Nube y carpeta del entorno (`vintagitozzz/dev`, `/staging`, `/prod`) |
| `VITE_UPLOAD_MAX_MB`, `VITE_DOCS_MAX_MB` | Topes de subida que valida el panel antes de enviar |
| `VITE_CURRENCY_CODE`, `VITE_LOCALE` | Moneda (ISO 4217) y formato de precios |
| `VITE_GA4_MEASUREMENT_ID` | ID de medición de GA4; vacío no carga GA4 |
| `VITE_GOOGLE_SITE_VERIFICATION` | Token de verificación de Search Console; vacío no agrega la meta |
| `VITE_MOCK_WHATSAPP_PHONE`, `VITE_MOCK_RESERVA_MINUTOS`, `VITE_MOCK_ADMIN_PASSWORD` | Solo para el mock |
| `CORE_API_URL` | Solo para `vercel.ts`, sin prefijo `VITE_` (no llega al bundle): URL absoluta del Core API a la que Vercel reenvía `/api/*`, el sitemap, la clave de IndexNow y las rutas de bots |
| `PROXY_SECRET` | Solo en el env de Vercel, como secreto: Vercel lo manda al Core API en cada `/api/*`; igual al `PROXY_SECRET` del Core API |
| `VERCEL_ENV` | La define Vercel en el build. Fuera de `production`, `robots.txt` es `Disallow: /` y todo responde `X-Robots-Tag: noindex, nofollow` |

**Core API** (`backend/.env`; las que tienen valor por defecto en `env.js` son opcionales)

| Variables | Uso |
|---|---|
| `NODE_ENV`, `LOG_LEVEL`, `PORT`, `TRUST_PROXY` | Entorno, nivel de log, puerto y saltos de proxy confiables para leer la IP real |
| `PROXY_SECRET` | Secreto compartido con la ruta `/api/*` de Vercel (32+ caracteres). Solo una petición que lo trae cuenta un salto más de `X-Forwarded-For` para los límites por IP; sin él, el límite usaría la IP de Vercel para todos |
| `CORS_ORIGINS` | Orígenes del frontend, separados por comas |
| `COOKIE_SAME_SITE`, `COOKIE_SECURE` | Cookie del refresh token. Con el API en el mismo origen (Vercel reenvía `/api/*`): `lax` y `true`. `none` exige `COOKIE_SECURE=true` y solo sirve con front y API en sitios distintos, que Safari no acepta |
| `MONGODB_URI`, `MONGODB_DB` | Conexión y base del entorno |
| `JWT_SECRET`, `JWT_ACCESS_TTL` | Secreto HS256 (32 caracteres como mínimo) y vigencia del access token |
| `REFRESH_TOKEN_TTL_DAYS`, `REFRESH_REUSE_GRACE_MS` | Vigencia del refresh token y margen en que reusar uno recién rotado se rechaza sin cerrar todas las sesiones |
| `LOGIN_MAX_INTENTOS`, `LOGIN_BLOQUEO_MIN`, `AUTH_RATE_LIMIT` | Bloqueo del acceso por IP y correo, y límite de peticiones de `/api/auth/*` |
| `RESET_CODE_TTL_MIN`, `RESET_CODE_MAX_INTENTOS` | Vigencia e intentos del código de recuperación |
| `BREVO_API_KEY`, `MAIL_FROM` | Correo transaccional con el código de recuperación |
| `ORDERS_RATE_LIMIT_PER_MIN`, `EVENTS_RATE_LIMIT_PER_MIN`, `ASSISTANT_RATE_LIMIT_PER_MIN` | Límites por minuto de pedidos, eventos y asistente |
| `RESERVA_MINUTOS` | Minutos que una prenda queda reservada |
| `COVER_MAX_COLLECTIONS`, `COVER_MAX_FEATURED` | Colecciones (5) y prendas destacadas (6) que admite la portada en Mi página |
| `WHATSAPP_BUSINESS_PHONE`, `CURRENCY_CODE`, `PRIVACY_NOTICE_VERSION` | Datos del negocio: teléfono, moneda y versión del aviso de privacidad |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Credenciales de Cloudinary y carpeta raíz del ambiente |
| `UPLOAD_MAX_MB`, `DOCS_MAX_MB` | Topes de subida de imágenes y de documentos |
| `DOCS_URL_TTL_SEC` | Segundos de vigencia del enlace firmado de un documento privado |
| `FEATURE_PREDICCION`, `FEATURE_ASISTENTE`, `IA_SERVICE_URL`, `AI_SERVICE_TOKEN`, `AI_TIMEOUT_MS` | Funciones de IA; con alguna activa, `IA_SERVICE_URL` y `AI_SERVICE_TOKEN` (secreto compartido con el servicio de IA, 32 caracteres como mínimo) son obligatorias |
| `FORECAST_HORIZON_WEEKS`, `FORECAST_HISTORY_WEEKS` | Semanas que predice el modelo y semanas de historial del dataset de entrenamiento |
| `GA4_MEASUREMENT_ID`, `GA4_API_SECRET`, `GA4_TIMEOUT_MS` | Opcionales: compra a GA4 por Measurement Protocol al pasar un pedido a pagado; sin ID o secreto no se envía nada. Espera máxima de 3000 ms por defecto ([`docs/SEO.md`](docs/SEO.md)) |
| `INDEXNOW_KEY`, `INDEXNOW_TIMEOUT_MS` | Opcionales: clave de IndexNow (8 a 128 caracteres `[A-Za-z0-9-]`, una por ambiente) para avisar a Bing y demás motores cuando cambia una prenda pública; sin clave no se avisa. Espera máxima de 3000 ms por defecto ([`docs/SEO.md`](docs/SEO.md)) |
| `INSTAGRAM_ACCESS_TOKEN` | Opcional: sincronización de Instagram |

**Base de datos** (`database/.env`)

| Variable | Uso |
|---|---|
| `MONGODB_URI`, `MONGODB_DB` | Cluster y base (`vintagitozzz_dev` o `vintagitozzz_staging`) |
| `DB_ENV_FILE` | Archivo de entorno alternativo, por ejemplo `.env.staging` |
| `ALLOW_PRODUCTION_DB` | Solo en línea en el comando, nunca en `.env`: igual a `MONGODB_DB` habilita una base de producción en `db:migrate`, `db:seed` y `db:admin:create` |
| `SEED_USER_PASSWORD` | Contraseña de los usuarios sintéticos del seed |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Primer administrador del panel |

## Scripts

Desde la raíz del repositorio:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite |
| `npm run build` | Build de producción en `frontend/dist` |
| `npm run lint` | ESLint de los tres workspaces |
| `npm test` | Vitest de los tres workspaces; `database` y `backend` levantan `mongod` en memoria y lo descargan la primera vez |
| `npm run db:migrate` | Aplica las migraciones de MongoDB en la base de `database/.env` (dev y staging; producción solo con `ALLOW_PRODUCTION_DB`) |
| `npm run db:seed` | Carga `seed/` en dev o staging. En producción, solo con `ALLOW_PRODUCTION_DB`, carga el catálogo y el sitio, sin usuarios, pedidos ni costos sintéticos |
| `npm run db:admin:create` | Crea el primer administrador del panel |
| `npm run db:indexes:check` | Verifica con `explain` que el catálogo usa índices |
| `npm run dev --workspace backend` | Core API en `:4000` con recarga (`--watch`) |
| `npm run start --workspace backend` | Core API sin recarga |
| `npm run lint:fix --workspace backend` | ESLint con corrección automática en el Core API |
| `npm run media:upload` | Sube las fotos de `seed/media-sources.json` a Cloudinary (`-- --dry-run` para revisar sin subir) |

## Estado del Core API

`backend/` (`@vintagitozzz/backend`) importa conexión, modelos y contraseñas de `@vintagitozzz/database`
y no declara modelos propios. Las rutas viven en `backend/src/routes/` (`authRoutes`, `publicRoutes`,
`adminRoutes`) y `GET /health` responde 200 con la base conectada o 503. Los jobs de `node-cron`
(liberar reservas, publicar programadas, segmentos de clientes y, con token, Instagram) arrancan con
el servidor.

| Grupo | Rutas implementadas |
|---|---|
| Autenticación | `POST /api/auth/login`, `/refresh`, `/logout`; `PATCH /api/auth/perfil`; `POST /api/auth/recuperar`, `/recuperar/verificar`, `/recuperar/cambiar` |
| Públicas | `GET /api/estilos`, `/api/tipos`, `/api/productos`, `/api/productos/destacados`, `/api/productos/:id`, `/api/sitio`, `/api/social/publicaciones`; `POST /api/productos/disponibilidad`, `/api/pedidos`, `/api/eventos` |
| Panel (`/api/admin`, con Bearer) | Productos (`POST`, `PATCH`), estilos, colecciones y tipos (`POST`, `PATCH`, `DELETE`), `dashboard`, pedidos, clientes, documentos, reportes (`/reportes/:tipo`), importación de ventas, predicciones, asistente, publicaciones y perfiles de redes, `PUT /sitio/imagenes/:bloque` |

Autenticación: el access token (JWT HS256) viaja como `Authorization: Bearer`; el refresh token es
una cookie HttpOnly limitada a `/api/auth` que rota en cada uso. Reusar uno ya rotado cierra todas
las sesiones del usuario, salvo dentro de `REFRESH_REUSE_GRACE_MS`. Cambiar la contraseña, por
recuperación o por perfil, revoca los refresh tokens vigentes. Los roles son `admin` y `curador`.

**Estado del Core API:**

Todos los endpoints del catálogo, taxonomías, sitio, redes, eventos, pedidos, reservas, finanzas, reportes, dashboard y asistente han sido completados y probados según los contratos del frontend y OpenAPI (`docs/api/openapi-panel-adicional.yaml`). No quedan endpoints pendientes.
- Carpetas de Cloudinary por ambiente: el servidor sube a `CLOUDINARY_FOLDER` más la subcarpeta `site`, `products` o `documents` y
  guarda el `public_id` completo, mientras el modelo de datos y el frontend esperan el `public_id` relativo.

Mientras eso no esté, el frontend se prueba con el mock y el Core API con sus propias pruebas.

## Estructura del repositorio

```
.
├── frontend/                 Aplicación React (Vite)
│   ├── public/assets/        Íconos, mascota y logos de marca del equipo de diseño
│   ├── public/fonts/         DM Sans, Coolvetica y Moon Get en WOFF2
│   └── src/
│       ├── components/       ui/ (botones, modal, badges…) y layout/ (barra, pie)
│       ├── features/         landing, catalog, checkout, admin, dev
│       ├── services/         Cliente HTTP y un servicio por dominio
│       ├── context/ hooks/   Carrito, sesión y contenido del sitio
│       ├── lib/ utils/       Entorno, precios, analítica y URLs de Cloudinary
│       ├── mocks/            Handlers de MSW por dominio
│       └── styles/theme.css  Tokens de diseño (colores, fuentes, radios)
├── backend/                  Core API en Express 5 (@vintagitozzz/backend)
│   ├── src/                  app.js y server.js; config/ (env.js con Zod, logger, cloudinary), routes/,
│   │                         controllers/, services/, middlewares/, schemas/, jobs/, utils/
│   ├── test/                 Vitest + Supertest sobre un replica set de MongoDB en memoria
│   └── eslint.config.js      ESLint flat con @stylistic; solo env.js puede leer process.env
├── database/                 Capa de datos en MongoDB Atlas (@vintagitozzz/database)
│   ├── migrations/           Colecciones, índices y taxonomías iniciales (migrate-mongo)
│   ├── scripts/              seed.js, create-admin.js y check-indexes.js
│   └── src/                  lib/ (conexión, entorno, contraseñas), models/, seed/, test/
├── seed/                     Catálogo, sitio, pedidos y usuarios de prueba: alimenta el mock y `npm run db:seed`
├── scripts/                  Importación de recursos y subida a Cloudinary
├── docs/                     Arquitectura, base de datos, diseño, contribución, bitácora y contrato OpenAPI
└── .github/workflows/ci.yml  Integración continua
```

## Datos semilla y mock del API

- `seed/catalog.json`: 35 prendas reales del inventario con SKU, precio en bolivianos, estilo,
  tipo, colección y fotos. Talla, medidas, condición y costo se completan desde el panel.
- `seed/site.json`: textos y fotos de la portada, marcas, categorías, colecciones y perfiles sociales.
- `seed/orders.dev.json`, `seed/users.dev.json` y `seed/costs.dev.json` (precio de compra por SKU): **datos
  sintéticos** solo para desarrollo y pruebas.
- `seed/media-sources.json`: relación entre cada `public_id` de Cloudinary y su archivo original.

El mock (`frontend/src/mocks/`) sigue los contratos del TRD §4 y los de
`docs/api/openapi-panel-adicional.yaml`. Para apuntar al Core API real se cambian `VITE_API_MOCK=false` y
`VITE_API_URL`; el código del frontend no cambia, pero las pantallas que dependen de los endpoints
pendientes (ver [Estado del Core API](#estado-del-core-api)) no funcionan hasta que existan.

## Imágenes en Cloudinary

La base de datos guarda solo el `public_id` relativo (por ejemplo `products/nike_sudadera_negra1`).
`frontend/src/utils/cloudinary.js` arma la URL con la nube y la carpeta del entorno, entrega
`f_auto,q_auto` y un `srcset` de 400, 800 y 1200 px. Los documentos privados de finanzas se guardan
como `authenticated` y el panel los abre con una URL firmada de 5 minutos que entrega el servidor.

Para cargar las fotos en una carpeta nueva:

```bash
cld login                                    # sesión del CLI de Cloudinary
export ASSETS_DIR="/ruta/a/Assets" CLOUDINARY_FOLDER=vintagitozzz/staging
npm run media:upload -- --dry-run            # muestra el plan sin subir
npm run media:upload
```

`UPLOAD_CONCURRENCY` (4 por defecto) limita las subidas en paralelo y `CLD_CONFIG` elige una configuración guardada del CLI. La subida nunca sobrescribe (`overwrite=false`) y etiqueta cada archivo con `vintagitozzz,seed`.

## Pruebas e integración continua

```bash
npm run lint     # los tres workspaces
npm test         # los tres workspaces
npm run build    # frontend
```

`database` y `backend` usan `mongodb-memory-server`: el primer `npm test` descarga el binario de
`mongod`. No tocan Atlas.

Cada push y pull request a `dev` o `main` corre en GitHub Actions (`.github/workflows/ci.yml`) con la
versión de Node de `.nvmrc`:

| Job | Qué corre |
|---|---|
| `frontend` | `npm ci`, lint y pruebas del frontend, build con variables de CI y `npm audit --audit-level=high` |
| `database` | `npm ci`, lint y pruebas de `database` |
| `backend` | `npm ci`, lint y pruebas de `backend` |
| `atribucion` | Solo en pull requests: rechaza commits con atribución a un asistente de IA |

Un pull request entra solo con la integración en verde.

## Entornos y despliegue

| Entorno | Rama | Frontend | Datos y medios |
|---|---|---|---|
| Desarrollo | `dev` y local | Vite en `:5173` con mock o Core API local en `:4000` | Atlas `vintagitozzz_dev`, Cloudinary `vintagitozzz/dev` |
| Staging | promoción desde `dev` | Vercel (vista previa) | Atlas `vintagitozzz_staging`, Cloudinary `vintagitozzz/staging` |
| Producción | `main` | Vercel | Atlas `vintagitozzz_prod` (no creada, bloqueada en `database/`), Cloudinary `vintagitozzz/prod` |

El trabajo diario ocurre en desarrollo y staging. Producción forma parte del repositorio, pero
cada publicación en `main` y cada despliegue de producción requieren **permiso explícito del
responsable del proyecto**.

### SEO en Vercel

- `vercel.ts` (en la raíz) arma la configuración con `frontend/scripts/deployConfig.js`. Antes del
  sistema de archivos reenvía `/api/*` (con la cabecera del `PROXY_SECRET` de Vercel), `/sitemap.xml` y
  `/indexnow-key.txt` y, solo para los user-agents de buscadores y redes, `/`, `/catalogo/:estilo[/:coleccion]` y
  `/prenda/:id` al Core API de `CORE_API_URL`. Todo lo demás sigue en el fallback SPA a `index.html`. Con
  `VITE_API_MOCK=true` no hay rutas al Core API.
- `vercel.ts` se compila en la máquina que corre `vercel deploy`, con su `process.env`: antes de desplegar se
  exportan `CORE_API_URL`, `VITE_API_MOCK` y `VERCEL_ENV` (`preview` o `production`, igual al `--target`).
  Sin `VERCEL_ENV=production` el deploy sale con `noindex`.
- `robots.txt` no se versiona: lo genera el build de Vite. En producción bloquea `/admin`, `/carrito` y
  `/dev` y anuncia el sitemap de `VITE_SITE_URL`; con cualquier otro `VERCEL_ENV` es `Disallow: /`.
- En el navegador, `components/seo/SeoHead.jsx` pone título, descripción, canónica sin query string,
  Open Graph y JSON-LD con los mismos builders que el Core API (`@vintagitozzz/database/seo`). El panel
  y el carrito llevan `noindex, nofollow`.

## Contribuir

Ramas `feat/<modulo>` desde `dev`, pull request hacia `dev` y commits en español con
[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/). El detalle está en
[`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md).

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Frontend y Core API: capas, datos, configuración, autenticación, mock, seguridad y despliegue |
| [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md) | Colecciones, índices, migraciones, entornos de Atlas y datos semilla |
| [`docs/AVANCE_BASE_DE_DATOS.md`](docs/AVANCE_BASE_DE_DATOS.md) | Avance del área de base de datos: hecho, verificado y pendiente |
| [`docs/SEO.md`](docs/SEO.md) | Sitemap, robots, canonical, Open Graph, JSON-LD, rutas de bots, feed de Merchant Center, IndexNow, GA4 y pasos en Search Console y Bing |
| [`docs/DISENO.md`](docs/DISENO.md) | Tokens, tipografías, recursos por pantalla y medidas de los wireframes |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Ramas, commits y revisión |
| [`docs/api/openapi-panel-adicional.yaml`](docs/api/openapi-panel-adicional.yaml) | Endpoints del panel que no están en el TRD v1.4, con su estado en el Core API |
| [`docs/CAMBIOS_PRD_TRD.md`](docs/CAMBIOS_PRD_TRD.md) | Cambios propuestos a la próxima versión del PRD y el TRD |
| [`docs/BITACORA.md`](docs/BITACORA.md) | Estado de cada unidad, fusiones en `dev`, conflictos resueltos y pendientes |

## Créditos y licencias

- Diseño de interfaz, mascota, íconos y fotografías: equipo UI/UX del proyecto (Eleanor Saucedo,
  Laura Flores, Bruno Pedraza, Marifer Carballo).
- Íconos complementarios de [Lucide](https://lucide.dev) (ISC) y [Simple Icons](https://simpleicons.org) (CC0);
  detalle en `frontend/public/assets/icons/NOTICE.md`.
- DM Sans (SIL Open Font License). Coolvetica y Moon Get se usan con autorización para este
  proyecto universitario, sin fines comerciales.
- Los logotipos de marcas pertenecen a sus dueños y se muestran solo para identificar las prendas.

Proyecto universitario de uso privado; no se distribuye bajo licencia abierta.
