# Arquitectura del frontend

Implementa la capa de interfaz del TRD v1.4 (§2). Las decisiones de arquitectura D-01 a D-08 y
los contratos de API viven en el TRD; este documento explica cómo se reflejan en el código.

## Estructura (`frontend/src/`)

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

## Datos y configuración (cero valores fijos)

- **Todo dato de negocio sale del API**: prendas, estilos, colecciones, tipos, precios, textos de la
  landing, perfiles sociales, marcas del carrusel, KPI y reportes.
- **`seed/`** (raíz del monorepo) alimenta el mock en desarrollo y pruebas, y sirve al equipo de
  backend como datos iniciales. `catalog.json` y `site.json` salen del inventario y de los assets
  reales del cliente; `orders.dev.json` y `users.dev.json` son **sintéticos** y nunca van a producción.
- **Configuración por entorno** en variables `VITE_*` (`frontend/.env.example`).
- **Imágenes (TRD v1.4 §2 y 4.7, D-09)**: MongoDB guarda solo el `public_id` relativo
  (`products/fubu_solera1`); `utils/cloudinary.js` arma la URL del CDN con
  `VITE_CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_FOLDER` (`vintagitozzz/dev`, `/staging`, `/prod`),
  con `f_auto,q_auto` y srcset `w_400`, `w_800`, `w_1200`.
- **Documentos privados**: viven en Cloudinary con `type: authenticated`; el panel nunca arma su URL,
  pide `GET /api/admin/documentos/:id` y abre la URL firmada de 5 minutos que devuelve el servidor.
- **Arranque en frío**: el plan gratuito de Render tarda en despertar; `apiClient` usa
  `VITE_API_TIMEOUT_MS` holgado y cada pantalla muestra un estado de carga claro (TRD v1.4 §7).

## Mock del API (MSW)

Con `VITE_API_MOCK=true` el navegador responde con `src/mocks/` siguiendo los contratos del TRD §4,
incluidas las reglas de negocio que el frontend necesita probar: reserva todo o nada con 409,
`Idempotency-Key`, total calculado en el servidor, enlace `wa.me` sin datos personales, bloqueo de
acceso tras 5 intentos, rutas públicas sin `costo`. Cuando el Core API esté listo basta
`VITE_API_MOCK=false` y `VITE_API_URL`.

## Endpoints que piden los wireframes y no están en el TRD v1.4

Los wireframes del panel incluyen pantallas que el TRD no lista. Su contrato completo está en
`docs/api/openapi-panel-adicional.yaml` (OpenAPI 3.1); el frontend y el mock ya lo usan y el Core API
lo implementa igual:

| Pantalla | Endpoint propuesto |
|---|---|
| Olvidaste tu contraseña / Código / Cambia tu contraseña | `POST /api/auth/recuperar`, `POST /api/auth/recuperar/verificar`, `POST /api/auth/recuperar/cambiar` |
| Perfil del administrador (nombre, correo, contraseña) | `PATCH /api/auth/perfil` |
| Mi página: carrusel de marcas, destacados y colecciones de portada | `PATCH /api/admin/sitio` |
| Inventario: subir fotos de una prenda | `POST /api/admin/productos/imagenes` |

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

La capa de datos (`database/`: modelos, migraciones, índices y seed en Atlas) se describe en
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
