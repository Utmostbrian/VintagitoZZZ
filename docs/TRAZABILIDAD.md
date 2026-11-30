# Matriz de trazabilidad: PRD y TRD v1.4.1 contra código y pruebas

Relaciona cada requisito del PRD v1.4.1 (RF-01 a RF-28 y RNF-01 a RNF-10) y las secciones del TRD v1.4.1 con
el código que lo implementa y las pruebas que lo cubren. Revisada sobre `dev` en `912b5d2` (30/11/2026). Las
decisiones que cambian un requisito están en [`CAMBIOS_PRD_TRD.md`](CAMBIOS_PRD_TRD.md) y se citan por número.

Estados:

- **Cumple**: implementado y con prueba automática.
- **Parcial**: implementado en parte, o sin la pantalla que pide el PRD; la columna «Estado» dice qué falta.
- **Fuera de la interfaz**: el Core API lo implementa, pero ningún wireframe dibuja la pantalla (cambio 7).
- **Operativo**: depende de la configuración o de la operación, no del código.

Rutas abreviadas: `services/`, `middlewares/` y `utils/` cuelgan de `backend/src/`; `test/` es `backend/test/`;
`models/` y `lib/` cuelgan de `database/src/`. Los componentes y pruebas del frontend se nombran por archivo.

## Requisitos funcionales

| ID | Requisito (resumen) | Core API y datos | Frontend | Pruebas | Estado |
|---|---|---|---|---|---|
| RF-01 | Navegar por estilo y colección | `ProductoService.listar`, `GET /api/estilos`, `GET /api/productos` | `CatalogPage`, `CollectionPage`, `StyleGrid` | `test/catalog.test.js`, `CatalogPage.test.jsx`, `CollectionPage.test.jsx` | Cumple. Sin índice `/colecciones` (cambio 7) |
| RF-02 | Filtrar por tipo, talla, precio y disponibilidad | `ProductoService.listar(filtros)` acepta todos los filtros | `useFilters`, `CategorySelect`, `StyleFilter` | `test/catalog.test.js`, `useFilters.test.jsx`, `CategorySelect.test.jsx` | Parcial: la interfaz solo filtra por tipo y estilo, como el wireframe (cambios 7 y 34) |
| RF-03 | Búsqueda por texto | `ProductoService.listar` con `q` | Búsqueda de `Navbar` y `CatalogPage` | `CatalogPage.test.jsx`, `Navbar.test.jsx` | Cumple |
| RF-04 | Ficha con galería, medidas, condición, talla, estilo, colección y precio | `ProductoService.obtener` | `ProductModal`, `ConditionMeter` | `ProductModal.test.jsx` | Cumple. Versión móvil literal (cambio 43) |
| RF-05 | Vendidas fuera del listado y en archivo | `ProductoService.listar` excluye `vendida` por defecto | `CatalogPage`, `ProductGrid` | `CatalogPage.test.jsx`, `useProductPages.test.jsx` | Parcial: sin sección de archivo, que ningún wireframe dibuja |
| RF-06 | Destacados por período | `GET /api/productos/destacados`, `SitioService.actualizar` (`destacados`) | `FeaturedGrid`, `SiteEditor` | `LandingPage.test.jsx`, `SiteEditor.test.jsx` | Parcial: el Core API no tiene prueba propia de las fechas de inicio y fin |
| RF-07 | Carrito sin cuenta, sin duplicados | Sin servidor | `CartContext`, `CartPage` | `CartContext.test.jsx`, `CartPage.test.jsx` | Cumple |
| RF-08 | Verificar disponibilidad al abrir el carrito y antes de pedir | `POST /api/productos/disponibilidad` | `useCartItems`, `CartContext` | `test/catalog.test.js`, `CartPage.test.jsx` | Cumple. El aviso solo se anuncia al lector de pantalla (cambio 7) |
| RF-09 | Pedido con nombre, teléfono y aviso de privacidad; WhatsApp | `PedidoService.crear`, `WhatsAppService.construirEnlace` | `CheckoutForm`, `OrderConfirmation`, `WhatsAppOrderButton` | `test/orders.test.js`, `CartPage.test.jsx` | Cumple. E2E de staging en verde el 30/11 |
| RF-10 | Reserva de 30 minutos y liberación | `ReservaService.reservar`, `reservaJob` (`RESERVA_MINUTOS`) | `OrderConfirmation` muestra el plazo | `test/orders.test.js`, `test/reservaConcurrente.test.js`, `test/integrityIssue52.test.js` | Cumple |
| RF-11 | Prenda perdida durante el pedido: 409 sin pedido parcial | `ReservaService.reservar` (409 `NO_DISPONIBLE`) | `useOrderSubmission`, `CartPage` | `test/reservaConcurrente.test.js`, `test/orders.test.js`, `CartPage.test.jsx` | Cumple. Aviso visible fuera de la interfaz (cambio 7) |
| RF-12 | Landing con marca, estilos, colecciones, destacados y catálogo | `SitioService.obtener` (`GET /api/sitio`) | `LandingPage`, `CategoryGrid`, `StyleGrid`, `FeaturedGrid` | `LandingPage.test.jsx`, `test/siteSocialEvents.test.js` | Cumple. Cascada de colecciones animada (#78) |
| RF-13 | Sección de redes en la landing | `SitioService.obtener` (`perfiles[].captura`), `instagramJob` | `SocialSection` | `LandingPage.test.jsx`, `test/siteSocialEvents.test.js`, `models.test.js` | Cumple con el cambio 44: la portada muestra la captura del perfil, no las publicaciones |
| RF-14 | Compartir prenda con UTM y publicaciones vinculadas | `ProductoService.obtener` (`publicaciones`), `POST /api/admin/social/publicaciones/:id/vincular` | No hay botón de compartir | `test/catalog.test.js` | Parcial: sin compartir con UTM ni publicaciones en la ficha; no están en los wireframes |
| RF-15 | Inicio de sesión, roles y bloqueo tras 5 intentos | `AuthService`, `middlewares/rateLimit.js` (`LOGIN_MAX_INTENTOS`, `LOGIN_BLOQUEO_MIN`), `authorize` de `middlewares/auth.js` | `LoginPage`, `RequireRole`, `sections.js` | `test/auth.test.js`, `LoginPage.test.jsx`, `PasswordRecovery.test.jsx` | Cumple. En WebKit la sesión se pierde al recargar (ver «Brechas») |
| RF-16 | Inventario: prendas y taxonomías | `ProductoService.crear/editar/eliminar`, `taxonomiaController` | `Inventory`, `ProductForm`, `CollectionModal` | `test/catalog.test.js`, `test/integrityIssue52.test.js`, `Inventory.test.jsx` | Cumple. El slug anterior redirige con 301 (`test/seo.test.js`) |
| RF-17 | Borrador, programada o publicada | `publicacionJob` (cada minuto), `ProductoService` | `ProductForm` | `test/integrityIssue52.test.js`, `test/indexNow.test.js`, `Inventory.test.jsx` | Cumple |
| RF-18 | Pedidos: cambio de estado y extensión de reserva | `PedidoService.cambiarEstado`, `ReservaService.extender`, `PATCH /api/admin/pedidos/:codigo` | Sin pantalla | `test/orders.test.js`, `test/integrityIssue52.test.js`, `test/orderPurchaseGa4.test.js` | Fuera de la interfaz |
| RF-19 | Ficha de cliente con pedidos, origen y segmento | `clienteController`, `segmentoJob` | Sin pantalla | Sin prueba de `/api/admin/clientes` | Fuera de la interfaz; sin prueba del Core API |
| RF-20 | Documentos con acceso firmado temporal | `DocumentoService.subir/listar/generarUrlFirmada/eliminar` | Sin pantalla | `test/adminFinance.test.js`, `test/reports.test.js`, `test/integrityIssue52.test.js` | Fuera de la interfaz |
| RF-21 | Reporte de Finanzas y CSV sanitizado | `ReporteService.generar('finanzas')`, `exportarCsv` | `Finance`, `FinancialReports`, `fileExport.js` | `test/adminFinance.test.js`, `test/reports.test.js`, `Finance.test.jsx` | Cumple (cambio 14) |
| RF-22 | Importar ventas desde CSV | `ReporteService.importarVentas` (`POST /api/admin/importar/ventas`) | Sin pantalla | `test/adminFinance.test.js` | Fuera de la interfaz |
| RF-23 | Predicción de demanda a 4 semanas | `PrediccionService`, `prediccionJob`, `ai-service` (`/forecast`) | Sin pantalla | `test/prediccion.test.js`, `ai-service/tests/test_forecast*.py` | Fuera de la interfaz; el chat responde consultas de predicción |
| RF-24 | Chat IA con catálogo cerrado de consultas | `AsistenteService.responder`, `ai-service` (`/assistant/plan`, `/assistant/answer`) | `AssistantChat`, `chatFormat.js` | `test/asistente.test.js`, `AssistantChat.test.jsx`, `ai-service/tests/test_assistant*.py` | Cumple. Sin tabla ni enlace al reporte (cambio 7) |
| RF-25 | Eventos de navegación y compra | `EventoService.registrar`, `enviarCompra` (GA4 Measurement Protocol) | `lib/analytics.js` con Consent Mode v2 | `test/siteSocialEvents.test.js`, `test/orderPurchaseGa4.test.js`, `analytics.test.js` | Cumple. GA4 real pendiente de ID (`VITE_GA4_MEASUREMENT_ID`) |
| RF-26 | Editar imágenes de la landing con texto alternativo | `SitioService.cambiarImagen` (`PUT /api/admin/sitio/imagenes/:bloque`) | `SiteEditor` | `SiteEditor.test.jsx`, `models.test.js` | Cumple |
| RF-27 | Tres KPI del dashboard | `ReporteService.resumenKpi` (`GET /api/admin/dashboard`) | `Dashboard` | `test/reports.test.js`, `Dashboard.test.jsx`, `dashboardKpis.test.js` | Cumple (cambio 20) |
| RF-28 | Editar perfiles y publicaciones de redes | `SocialService` (`/api/admin/redes/perfiles`, `/api/admin/social/publicaciones`) | `SocialEditor` | `test/siteSocialEvents.test.js`, `SocialEditor.test.jsx` | Parcial: la interfaz edita perfiles; publicaciones solo por API (cambio 7). La captura no se edita en el panel (cambio 44) |

## Requisitos no funcionales

| ID | Aspecto | Dónde se implementa | Pruebas o evidencia | Estado |
|---|---|---|---|---|
| RNF-01 | Core Web Vitals en el p75 | Código del panel separado, `ResponsiveImage` con prioridad en la primera foto | Sin medición de campo | Operativo: se mide con tráfico real en producción |
| RNF-02 | Imágenes WebP/AVIF con `srcset` y carga diferida | `ResponsiveImage`, `frontend/src/utils/cloudinary.js` (`f_auto,q_auto`) | `ResponsiveImage.test.jsx` | Cumple |
| RNF-03 | Móvil y escritorio desde 360 px, sin scroll horizontal | `theme.css` (`mobile-canvas`, `--design-scale`) | `designScale.test.js`, medidas de Playwright de los PR #57, #67, #68 y #73 | Cumple (cambios 18, 40 y 43). Filtros en panel inferior fuera de la interfaz (cambio 7) |
| RNF-04 | WCAG 2.2 AA | `tap-area`, `focus-stroke`, anillo de foco global, `Modal` | `Modal.test.jsx`, `CartPage.test.jsx`, `CatalogPage.test.jsx`, `Inventory.test.jsx` | Parcial: enlaces del pie, tramos de la barra de Categorías y filas de «Filtrar» bajo 44 px (cambio 43) |
| RNF-05 | Del carrito a WhatsApp en tres pasos y dos campos | `CheckoutForm` | `CartPage.test.jsx`, E2E de staging | Cumple |
| RNF-06 | Seguridad del panel | argon2, JWT de 15 min, refresh rotado, bloqueo, `costo` solo admin | `test/auth.test.js`, `test/integrityIssue52.test.js`, `LoginPage.test.jsx` | Cumple. HTTPS lo da cada plataforma |
| RNF-07 | Datos personales mínimos y consentimiento | `models/customer.js`, `BrowsingNotice`, `AsistenteService` (rechaza datos de clientes) | `test/orders.test.js`, `test/asistente.test.js`, `analytics.test.js`, `CartPage.test.jsx` | Cumple |
| RNF-08 | 99 % mensual y respaldo diario cifrado | Fuera del código | Respaldo manual con `mongodump` antes de cada promoción | Operativo: falta el respaldo programado y la prueba de restauración |
| RNF-09 | La tienda sigue sin la IA | `aiServiceClient` (`AI_TIMEOUT_MS`), `FEATURE_*`, 503 `IA_NO_DISPONIBLE` | `test/aiServiceClient.test.js`, `test/asistente.test.js`, `AssistantChat.test.jsx` | Cumple |
| RNF-10 | Dos últimas versiones de Chrome, Safari, Firefox y Edge | Escalón sin `zoom` fluido para Firefox y Safari anterior a 18.2 | E2E en Chromium y WebKit | Parcial: sin prueba en Firefox, Safari real ni iPhone |

## TRD v1.4.1

| Sección | Contenido | Código | Pruebas | Estado |
|---|---|---|---|---|
| §3 Modelo de datos | 16 colecciones, `password_resets` y `refresh_tokens` | `database/src/models/`, migraciones `20261123120000` a `20261202120000` | `models.test.js`, `database/src/test/migrations.test.js` | Cumple (cambios 8 a 12, 14, 38, 44 y 45) |
| §3 Índices | Consultas del catálogo con índice | `20261123120000-crear-colecciones-e-indices` | `lib/queryPlans.test.js`, `npm run indexes:check` (13 de 13 en staging) | Cumple |
| §4 Contratos | Endpoints públicos y del panel | `backend/src/routes/` | `test/app.test.js`, `test/domainSchemas.test.js` y las pruebas por módulo | Cumple. Adicionales del panel en `api/openapi-panel-adicional.yaml` |
| §4.1 y §4.2 | Reserva transaccional, expiración y publicación programada | `ReservaService`, `reservaJob`, `publicacionJob`, `job_locks` | `test/reservaConcurrente.test.js`, `test/integrityIssue52.test.js` | Cumple |
| §4.4 | Predicción y asistente | `ai-service/`, `PrediccionService`, `AsistenteService` | `ai-service/tests/`, `test/prediccion.test.js`, `test/asistente.test.js` | Cumple. Entrenamiento no probado en staging |
| §4.5 | Analítica y redes | `EventoService`, `instagramJob`, `tokenRenovacionJob` | `test/siteSocialEvents.test.js`, `test/orderPurchaseGa4.test.js` | Parcial: sin `INSTAGRAM_ACCESS_TOKEN` en ningún ambiente |
| §4.6 | Variables de entorno | `backend/src/config/env.js`, `ai-service/app/config.py` | `test/config.test.js`, `ai-service/tests/test_config.py` | Cumple |
| §4.7 | Cloudinary sin metadatos y documentos firmados | `services/mediaStorage.js` (`utils/stripExif.js`), `DocumentoService` | `test/integrityIssue52.test.js` | Cumple. `scripts/cloudinary/upload-media.sh` no quita metadatos (ver «Brechas») |
| §5 Seguridad | Cookies, CORS, límites de tasa, roles | `backend/src/app.js`, `middlewares/auth.js`, `middlewares/rateLimit.js` | `test/auth.test.js`, `test/app.test.js`, `test/errorHandler.test.js` | Parcial: cookie de refresh entre sitios (ver «Brechas») |
| §8 Entornos | dev y staging en Atlas; producción bloqueada | `database/src/lib/env.js` (`assertNotProduction`) | `lib/env.test.js` | Cumple (cambio 13) |
| SEO (fuera del TRD) | Sitemap, bots, Merchant Center, IndexNow | `SeoService`, `IndexNowService`, `vercel.ts` | `test/seo.test.js`, `test/merchantListing.test.js`, `test/indexNow.test.js`, `deployConfig.test.js` | Cumple (cambio 45) |

## Brechas abiertas

1. **Pantallas sin wireframe** (RF-18, RF-19, RF-20, RF-22, RF-23): el Core API las implementa y el panel no las
   muestra. `frontend/src/services/adminService.js` exporta `adminOrders`, `adminCustomers`, `adminDocuments`,
   `getDocumentDownloadUrl`, `uploadDocument` e `importSalesCsv`, que ninguna pantalla usa. Hay que dibujarlas o
   retirar esos requisitos de la v1 (propuesta del cambio 7).
2. **RF-19 sin prueba del Core API**: ninguna prueba llama a `GET /api/admin/clientes`.
3. **RF-06 sin prueba del Core API** para las fechas de inicio y fin de los destacados.
4. **Sesión del panel en WebKit**: la cookie de refresh es de terceros entre `vercel.app` y `onrender.com`; al
   recargar, Safari vuelve al login (E2E de staging del 30/11). Brave y Firefox con bloqueo estricto no se probaron.
5. **`SocialService.crearPerfil`** acepta un enlace de cualquier dominio, no solo de Instagram o TikTok
   (preexistente).
6. **Navegadores**: sin prueba en Firefox, en Safari anterior a 18.2 ni en un iPhone real (RNF-10).
7. **Respaldo** programado y prueba de restauración pendientes (RNF-08).
