# Arquitectura del frontend

Implementa la capa de interfaz del TRD v1.3 (§2). Las decisiones de arquitectura D-01 a D-08 y
los contratos de API viven en el TRD; este documento explica cómo se reflejan en el código.

## Estructura (`frontend/src/`)

```
components/ui/        Button, Badge, Modal, Skeleton, Toast, Icon, ResponsiveImage
components/layout/    Navbar, Footer, PublicLayout, NotFound
features/landing/     LandingPage (Hero, StyleGrid, FeaturedGrid, SocialSection), AboutPage
features/catalog/     CatalogPage, CollectionsPage, CollectionPage, ProductCard, ProductModal,
                      FilterPanel, ActiveFilterChips, ConditionMeter
features/checkout/    CartPage (CartSummary, CheckoutForm, WhatsAppOrderButton)
features/admin/       AdminRoutes, shell/ (AdminLayout, sections, RequireRole, ProfileMenu),
                      auth/, dashboard/, inventory/ (ProductForm, ForecastView),
                      finance/ (OrdersInbox, ReportsView, DocumentsLibrary),
                      assistant/ (AssistantChat), social/ (SocialEditor), site-editor/ (SiteEditor)
features/dev/         UiKitPage (/dev/ui-kit: estados visuales antes de armar vistas)
services/             apiClient, productService, orderService, siteService, authService, adminService
hooks/  context/      useCart, useAsync, CartContext, SiteContext, AuthContext
lib/                  env, media (Cloudinary), money, analytics
mocks/                MSW: db.js sobre seed/, handlers por dominio
```

## Datos y configuración (cero valores fijos)

- **Todo dato de negocio sale del API**: prendas, estilos, colecciones, tipos, precios, textos de la
  landing, perfiles sociales, marcas del carrusel, KPI y reportes.
- **`seed/`** (raíz del monorepo) alimenta el mock en desarrollo y pruebas, y sirve al equipo de
  backend como datos iniciales. `catalog.json` y `site.json` salen del inventario y de los assets
  reales del cliente; `orders.dev.json` y `users.dev.json` son **sintéticos** y nunca van a producción.
- **Configuración por entorno** en variables `VITE_*` (`frontend/.env.example`).
- **Imágenes**: la base de datos guarda claves relativas (`products/fubu_solera1`); `lib/media.js`
  arma la URL de Cloudinary con `VITE_CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_FOLDER`
  (`f_auto,q_auto`, srcset de 240 a 1440 px).

## Mock del API (MSW)

Con `VITE_API_MOCK=true` el navegador responde con `src/mocks/` siguiendo los contratos del TRD §4,
incluidas las reglas de negocio que el frontend necesita probar: reserva todo o nada con 409,
`Idempotency-Key`, total calculado en el servidor, enlace `wa.me` sin datos personales, bloqueo de
acceso tras 5 intentos, rutas públicas sin `costo`. Cuando el Core API esté listo basta
`VITE_API_MOCK=false` y `VITE_API_URL`.

## Endpoints que piden los wireframes y no están en el TRD v1.3

Los wireframes del panel incluyen pantallas que el TRD no lista. El frontend los consume con estos
contratos propuestos; el equipo de backend debe validarlos antes de implementarlos:

| Pantalla | Endpoint propuesto |
|---|---|
| Olvidaste tu contraseña / Código / Cambia tu contraseña | `POST /api/auth/recuperar`, `POST /api/auth/recuperar/verificar`, `POST /api/auth/recuperar/cambiar` |
| Perfil del administrador (nombre, correo, contraseña) | `PATCH /api/auth/perfil` |
| Mi página: carrusel de marcas, destacados y colecciones de portada | `PATCH /api/admin/sitio` |
| Inventario: subir fotos de una prenda | `POST /api/admin/productos/imagenes` |

## Seguridad en el frontend (TRD §5)

- Access token solo en memoria; refresh en cookie HttpOnly (`credentials: 'include'`).
- El carrito guarda solo IDs y fechas en `localStorage`.
- Los permisos por sección (`features/admin/shell/sections.js`) son solo de interfaz; el servidor
  los repite en cada ruta.
- La analítica (GA4 y `POST /api/eventos`) se activa solo después de aceptar el aviso de cookies.
