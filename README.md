# VintagitoZZZ

Tienda en línea de prendas vintage de segunda mano. Cada prenda es única (una unidad por SKU): el
visitante arma un carrito sin crear cuenta y confirma el pedido por WhatsApp; el equipo administra
inventario, pedidos, finanzas, redes y la portada desde un panel con roles.

Este repositorio contiene el **frontend** y la **capa de datos** (MongoDB Atlas) descritos en el TRD
v1.4 y el PRD v1.4 del proyecto, junto con los datos semilla, los scripts de medios y el contrato de los endpoints que el panel necesita.

[![CI](https://github.com/Utmostbrian/VintagitoZZZ/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Utmostbrian/VintagitoZZZ/actions/workflows/ci.yml)

## Contenido

- [Qué incluye](#qué-incluye)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Variables de entorno](#variables-de-entorno)
- [Scripts](#scripts)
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
| `/colecciones/:slug` | Colección de un estilo; se abre desde «Nuestras Colecciones» de la portada (deportivos, old money, streetwear, vintage) |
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
  `VITE_GA4_MEASUREMENT_ID` (`docs/CAMBIOS_PRD_TRD.md`, cambio 30).

## Stack

| Capa | Herramienta |
|---|---|
| Interfaz | React 19.3, React Router 7, Tailwind CSS 4 (`@theme`) |
| Build | Vite 8, monorepo con workspaces de npm |
| Mock del API | MSW 2 sobre los datos de `seed/` |
| Base de datos | MongoDB Atlas M0, Mongoose 9, migrate-mongo, argon2id |
| Pruebas | Vitest 5, Testing Library, jsdom, mongodb-memory-server |
| Calidad | ESLint 9 con `jsx-a11y` y `react-hooks` |
| Medios | Cloudinary (`f_auto,q_auto`, srcset de 400, 800 y 1200 px) |
| Despliegue | Vercel (frontend); el Core API y el servicio de IA viven en Render, la base en MongoDB Atlas |

## Requisitos

- Node.js 26 LTS (`.nvmrc`) y npm 11.
- Para la base de datos: `mongosh` y MongoDB Database Tools; Atlas CLI para administrar el cluster.
- Para subir medios: [CLI de Cloudinary](https://cloudinary.com/documentation/cloudinary_cli) (`cld`) y `jq`.
- Para reimportar los recursos del equipo de diseño: ImageMagick 7, `unzip` y Python con `fonttools` y `brotli`.

## Instalación

```bash
git clone https://github.com/Utmostbrian/VintagitoZZZ.git
cd VintagitoZZZ
nvm use
npm ci
cp frontend/.env.example frontend/.env.development.local   # completar los valores
npm run dev                                                # http://localhost:5173
```

Con `VITE_API_MOCK=true` la aplicación funciona completa sin backend: el mock responde con los
datos de `seed/`. Las credenciales del panel en desarrollo son los usuarios sintéticos de
`seed/users.dev.json` con la contraseña que se defina en `VITE_MOCK_ADMIN_PASSWORD`.

Para trabajar contra el Core API real (`backend/`, Express 5 sobre `@vintagitozzz/database`):

```bash
cp backend/.env.example backend/.env    # completar los valores vacíos
npm run db:migrate                      # índices y colecciones en la base del entorno
npm run dev --workspace backend         # http://localhost:4000, GET /health responde el estado
```

El servidor valida su configuración al arrancar y no inicia si falta una variable o un secreto.

## Variables de entorno

Las del frontend viven en `frontend/.env.example` y las del Core API en `backend/.env.example`, cada
una con su explicación. Nunca se versionan valores reales: cada entorno las define en su `.env.*.local`,
en la configuración de Vercel (frontend) o en la de Render (Core API). En el Core API solo
`backend/src/config/env.js` lee `process.env`, y ESLint lo verifica.

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL base del Core API |
| `VITE_API_TIMEOUT_MS` | Tiempo máximo por petición; holgado por el arranque en frío de Render |
| `VITE_API_MOCK` | `true` usa el mock de MSW |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_FOLDER` | Nube y carpeta del entorno (`vintagitozzz/dev`, `/staging`, `/prod`) |
| `VITE_UPLOAD_MAX_MB`, `VITE_DOCS_MAX_MB` | Topes de subida que valida el panel antes de enviar |
| `VITE_CURRENCY_CODE`, `VITE_LOCALE` | Moneda (ISO 4217) y formato de precios |
| `VITE_GA4_MEASUREMENT_ID` | ID de medición de GA4; vacío no carga GA4 |
| `VITE_MOCK_WHATSAPP_PHONE`, `VITE_MOCK_RESERVA_MINUTOS`, `VITE_MOCK_ADMIN_PASSWORD` | Solo para el mock |

## Scripts

Desde la raíz del repositorio:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite |
| `npm run build` | Build de producción en `frontend/dist` |
| `npm run lint` | ESLint sobre el frontend, la base de datos y el Core API |
| `npm test` | Pruebas con Vitest de los tres workspaces |
| `npm run db:migrate` | Aplica las migraciones de MongoDB en la base de `database/.env` (solo dev y staging) |
| `npm run db:seed` | Carga `seed/` en dev o staging |
| `npm run db:admin:create` | Crea el primer administrador del panel |
| `npm run db:indexes:check` | Verifica con `explain` que el catálogo usa índices |
| `npm run media:upload` | Sube las fotos de `seed/media-sources.json` a Cloudinary (`-- --dry-run` para revisar sin subir) |
| `scripts/assets/import-ui-assets.sh` | Reimporta íconos, mascota, logos de marca y fuentes desde la carpeta `Assets/` del equipo de diseño |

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
│   ├── src/                  config/, routes/, controllers/, services/, middlewares/, schemas/, jobs/
│   └── test/                 Vitest + supertest sobre un replica set de MongoDB en memoria
├── database/                 Capa de datos en MongoDB Atlas (@vintagitozzz/database)
│   ├── migrations/           Colecciones, índices y taxonomías iniciales (migrate-mongo)
│   ├── scripts/              Seed, primer administrador y verificación de índices
│   └── src/                  lib/ (conexión, entorno, contraseñas), models/, seed/, test/
├── seed/                     Catálogo, contenido del sitio, pedidos y usuarios de prueba
├── scripts/                  Importación de recursos y subida a Cloudinary
├── docs/                     Arquitectura, diseño, contribución y contrato OpenAPI
└── .github/workflows/ci.yml  Integración continua
```

## Datos semilla y mock del API

- `seed/catalog.json`: 35 prendas reales del inventario con SKU, precio en bolivianos, estilo,
  tipo, colección y fotos. Talla, medidas, condición y costo se completan desde el panel.
- `seed/site.json`: textos y fotos de la portada, marcas, categorías, colecciones y perfiles sociales.
- `seed/orders.dev.json` y `seed/users.dev.json`: **datos sintéticos** solo para desarrollo y pruebas.
- `seed/media-sources.json`: relación entre cada `public_id` de Cloudinary y su archivo original.

El mock (`frontend/src/mocks/`) sigue los contratos del TRD §4 y los de
`docs/api/openapi-panel-adicional.yaml`. Para usar el Core API real basta `VITE_API_MOCK=false` y
`VITE_API_URL`; el código no cambia.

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
npm test         # pruebas unitarias y de integración con el mock
npm run lint
npm run build
```

Cada push y pull request a `dev` o `main` corre en GitHub Actions: `npm ci`, lint, pruebas,
build y `npm audit --audit-level=high`. Un pull request entra solo con la integración en verde.

## Entornos y despliegue

| Entorno | Rama | Frontend | Datos y medios |
|---|---|---|---|
| Desarrollo | `dev` y local | Vite en `:5173` con mock o Core API local | Atlas `vintagitozzz_dev`, Cloudinary `vintagitozzz/dev` |
| Staging | promoción desde `dev` | Vercel (vista previa) | Atlas `vintagitozzz_staging`, Cloudinary `vintagitozzz/staging` |
| Producción | `main` | Vercel | Atlas `vintagitozzz_prod` (no creada, bloqueada en `database/`), Cloudinary `vintagitozzz/prod` |

El trabajo diario ocurre en desarrollo y staging. Producción forma parte del repositorio, pero
cada publicación en `main` y cada despliegue de producción requieren **permiso explícito del
responsable del proyecto**.

## Contribuir

Ramas `feat/<modulo>` desde `dev`, pull request hacia `dev` y commits en español con
[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/). El detalle está en
[`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md).

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Capas, datos, configuración, mock, seguridad y despliegue |
| [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md) | Colecciones, índices, migraciones, entornos de Atlas y datos semilla |
| [`docs/AVANCE_BASE_DE_DATOS.md`](docs/AVANCE_BASE_DE_DATOS.md) | Avance del área de base de datos: hecho, verificado y pendiente |
| [`docs/DISENO.md`](docs/DISENO.md) | Tokens, tipografías, recursos por pantalla y medidas de los wireframes |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Ramas, commits y revisión |
| [`docs/api/openapi-panel-adicional.yaml`](docs/api/openapi-panel-adicional.yaml) | Endpoints del panel que no están en el TRD v1.4 |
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
