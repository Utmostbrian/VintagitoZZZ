# SEO y analítica

Cada sección la mantiene una unidad distinta; se fusionan sin pisarse.

Resumen de lo que hace la tienda para que buscadores, redes y Google Merchant Center la encuentren, y de
los pasos manuales que quedan en cada consola. El frontend (Vite, en Vercel) es una SPA; lo que un bot
necesita leer sin JavaScript lo sirve el Core API (Express, en Render).

## Mapa

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| `/sitemap.xml` | `SeoService.sitemapXml` (Core API), memorizado 20 min | Portada, estilos, colecciones y prendas publicadas con sus imágenes; tope de 50 000 URL |
| `robots.txt` | Plugin de Vite del frontend, generado en el build | En producción, `Disallow` de `/admin`, `/carrito` y `/dev`, más la línea `Sitemap:` con `VITE_SITE_URL`; con cualquier otro `VERCEL_ENV`, `Disallow: /` |
| `X-Robots-Tag` | `vercel.ts` (`buildVercelConfig`) | Fuera de producción (`VERCEL_ENV` distinto de `production`), toda respuesta lleva `X-Robots-Tag: noindex, nofollow`, también las que vienen del Core API |
| Canonical, Open Graph y Twitter | `SeoHead` del frontend (etiquetas de React 19) y plantillas de `backend/src/utils/seoTemplates.js` | Canonical absoluta con la URL pública; `noindex` en `/admin` y `/carrito` |
| JSON-LD | `database/src/lib/seo.js`, compartido por frontend y Core API | `Organization`/`WebSite` en portada, `BreadcrumbList` en catálogo y `Product` con `Offer` en cada prenda |
| Páginas para bots | `GET /api/seo/render/landing`, `/api/seo/render/catalogo/:estilo/:coleccion?`, `/api/seo/render/prenda/:id` | HTML con metadatos y JSON-LD para crawlers y vistas previas; slug histórico → 301; inexistente → 404 con `noindex` |
| Rutas de bots en Vercel | `vercel.ts` (`buildVercelConfig` de `frontend/scripts/deployConfig.js`) | `/api/*`, `/sitemap.xml` y `/indexnow-key.txt` van al Core API de `CORE_API_URL` para cualquier visitante. Googlebot, bingbot, WhatsApp, facebookexternalhit, Facebot, Twitterbot, Discordbot, LinkedInBot, Slackbot, TelegramBot y Applebot van al render del Core API antes de servir archivos; con `VITE_API_MOCK=true` no hay rutas al Core API |
| Feed de Merchant Center | `GET /api/seo/merchant-feed.xml` (`SeoService.merchantFeedXml`), memorizado 20 min | RSS 2.0 con el namespace `g:` (ver abajo) |
| IndexNow | `IndexNowService` y `GET /indexnow-key.txt` | Avisa a Bing, Yandex y demás motores IndexNow cuando cambia una prenda pública |
| Analítica | GA4 en el navegador con consentimiento; compra por Measurement Protocol | Sección «Analítica del servidor» |

Las respuestas HTML y XML públicas llevan `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`.

## Políticas comerciales (envío y devoluciones)

Viven en `site_content`, bloque `politicas_comerciales` (constante `MERCHANT_POLICIES_BLOCK`), con dos
subdocumentos opcionales. Los valores de `seed/site.json` son sintéticos: en cada ambiente los carga
el administrador.

| Campo | Contenido |
|---|---|
| `envio` | `pais` (ISO 3166-1 alfa-2), `costo` (≥ 0, en `CURRENCY_CODE`), `dias_preparacion` y `dias_transito` (`{ min, max }`, enteros con `min ≤ max`) |
| `devoluciones` | `pais`, `categoria` (`plazo_limitado`, `sin_plazo`, `no_permitidas`), `dias` (obligatorio con `plazo_limitado`), `metodo` (`correo`, `tienda`, `kiosco` o `null`) y `cargo` (`gratis`, `cliente` o `null`) |

- **Edición:** `PATCH /api/admin/sitio` con `{ "politicas_comerciales": { "envio": …, "devoluciones": … } }`,
  solo admin. Zod rechaza con 422 lo que no cumple; `null` quita una política. Mongo valida lo mismo con
  `$jsonSchema` (migración `20261201120000-politicas-comerciales`).
- **Lectura:** `GET /api/sitio` las expone en `bloques.politicas_comerciales` para que el frontend arme el
  mismo JSON-LD.
- **JSON-LD:** `productJsonLd` agrega `offers.shippingDetails` (`OfferShippingDetails`) y
  `offers.hasMerchantReturnPolicy` (`MerchantReturnPolicy`); si una política no está cargada, su
  propiedad se omite. La prenda siempre declara `itemCondition: UsedCondition`.

## Feed de Google Merchant Center

`GET /api/seo/merchant-feed.xml` responde RSS 2.0 (`application/xml`) con
`xmlns:g="http://base.google.com/ns/1.0"`. Se arma con un cursor sobre `products` y queda memorizado
20 minutos, igual que el sitemap: la ruta es pública y sin la caché cada petición recorrería el catálogo.
Un cambio de prenda o de políticas se ve en el feed cuando vence esa caché.

**Qué prendas entran:** publicadas, no vendidas, con precio mayor que 0 y al menos una foto.

| Atributo | Origen |
|---|---|
| `g:id` | `sku` |
| `g:title`, `g:description` | `titulo` y `descripcion` (cortada a 5000 caracteres) |
| `g:link` | `SITE_URL/prenda/:id` |
| `g:image_link`, `g:additional_image_link` | Fotos de Cloudinary (hasta 10 adicionales) |
| `g:availability` | `in_stock`; `out_of_stock` mientras la reserva está vigente |
| `g:price` | `precio` con dos decimales y `CURRENCY_CODE` |
| `g:condition` | `used` |
| `g:identifier_exists` | `no`: prendas únicas sin GTIN ni MPN |
| `g:product_type` | `Tipo > Estilo > Colección` |
| `g:size` | `talla_etiqueta` |
| `g:shipping` | Del bloque `politicas_comerciales.envio`, si está cargado |

**Antes de darlo de alta, revisar:**

- Bolivia no figura en la lista de países admitidos de Merchant Center
  ([answer/160637](https://support.google.com/merchants/answer/160637)). Hay que confirmar en la cuenta
  si acepta el país de venta y la moneda; si no, el feed queda listo pero Google no lo publica.
- Para ropa Google pide `color`, `gender`, `age_group` y `brand`
  ([especificación de datos de productos](https://support.google.com/merchants/answer/7052112)). El modelo `Product` no los
  tiene: agregarlos es una decisión de producto pendiente. Sin ellos Merchant Center marca advertencias
  o rechaza los artículos.
- Las devoluciones de Merchant Center se configuran en la cuenta
  ([answer/13692890](https://support.google.com/merchants/answer/13692890)); el feed no las lleva.

## IndexNow

Con `INDEXNOW_KEY` definida, el Core API avisa a `https://api.indexnow.org/indexnow` las URL de prenda
que cambian: al crear o publicar una prenda, al editar una publicada (también al despublicarla), al
eliminarla, cuando el job de programadas la publica y cuando un pedido pasa a `pagado`. Manda
`{ host, key, keyLocation, urlList }` en lotes de hasta 10 000 URL; `host` sale de `SITE_URL` y
`keyLocation` es `SITE_URL/indexnow-key.txt`.

- **Archivo de clave:** `GET /indexnow-key.txt` devuelve la clave en texto plano; sin clave, 404. Como
  `keyLocation` está en el dominio de la tienda, Vercel reenvía esa ruta al Core API igual que
  `/sitemap.xml` (`buildVercelConfig` de `frontend/scripts/deployConfig.js`). **Requisito:** antes de
  definir `INDEXNOW_KEY` en un ambiente, el frontend de ese ambiente tiene que estar desplegado con esa
  ruta y sin `VITE_API_MOCK=true`; si no, Vercel sirve `index.html`, IndexNow no valida la clave y rechaza
  todos los avisos (solo queda un `logger.warn`).
- **Best-effort:** nadie espera el aviso. Se corta a los `INDEXNOW_TIMEOUT_MS`, y un error de red o una
  respuesta no 2xx se registran con `logger.warn` (solo el estado); la operación sigue.
- **Fuera de alcance:** editar las políticas comerciales y cancelar un pedido no avisan.
- **Clave:** entre 8 y 128 caracteres `[A-Za-z0-9-]`, una por ambiente. Se genera con
  `node -e "console.log(crypto.randomUUID())"`. Es pública por diseño (se sirve en el archivo), pero no
  se versiona: cambia por ambiente.

Google no usa IndexNow; para Google cuentan el sitemap y Search Console.

## Variables por ambiente

| Variable | Dónde | Dev | Staging | Producción |
|---|---|---|---|---|
| `VITE_SITE_URL` | Frontend (Vercel) | `http://localhost:5173` | URL de staging | Dominio público |
| `VERCEL_ENV` | Build del frontend y `vercel.ts` | Sin definir (`noindex`) | `preview` (`noindex`) | `production` (indexable) |
| `SITE_URL` | Core API (Render) | Igual que `VITE_SITE_URL` | Igual que `VITE_SITE_URL` | Igual que `VITE_SITE_URL` |
| `CURRENCY_CODE` / `VITE_CURRENCY_CODE` | Core API / frontend | `BOB` | `BOB` | `BOB` |
| `INDEXNOW_KEY` | Core API | Vacía (equivale a no definirla) | Vacía, o una clave propia solo para probar | Clave propia |
| `INDEXNOW_TIMEOUT_MS` | Core API | 3000 por defecto | 3000 | 3000 |
| `GA4_MEASUREMENT_ID`, `GA4_API_SECRET`, `VITE_GA4_MEASUREMENT_ID` | Core API / frontend | Vacías | Propiedad de prueba | Propiedad real |

Staging no debe indexarse: no se da de alta en Search Console, Bing Webmaster ni Merchant Center, y
sin `INDEXNOW_KEY` no avisa a nadie. Además, como es un deploy de vista previa de Vercel (`VERCEL_ENV=preview`),
su `robots.txt` es `Disallow: /` y cada respuesta lleva `X-Robots-Tag: noindex, nofollow`, aunque el alias quede
abierto a visitantes sin sesión de Vercel. `vercel.ts` se compila en la máquina que corre `vercel deploy`: el
deploy de producción exporta `VERCEL_ENV=production` antes del comando, o sale con `noindex`.

## Pasos manuales en cada consola

**Google Search Console**

1. Agregar la propiedad de dominio y verificarla con el registro TXT de DNS.
2. En «Sitemaps», enviar `https://<dominio>/sitemap.xml`.
3. Con «Inspección de URLs», probar la portada, un catálogo y una prenda; la prenda debe mostrar
   «Fichas de comerciante» válidas en «Resultados enriquecidos».
4. Revisar «Páginas» y «Fichas de comerciante» la semana siguiente.

**Bing Webmaster Tools** ([IndexNow en Bing](https://www.bing.com/indexnow/getstarted))

1. Importar el sitio desde Search Console o verificarlo por DNS.
2. Enviar el mismo sitemap.
3. Definir `INDEXNOW_KEY` en el Core API de producción y comprobar que
   `https://<dominio>/indexnow-key.txt` devuelve la clave.
4. Publicar o editar una prenda y verla en «IndexNow» dentro de Bing Webmaster.

**Google Merchant Center** ([formato RSS del feed](https://support.google.com/merchants/answer/160589))

1. Confirmar país de venta y moneda (ver «Antes de darlo de alta»).
2. Verificar y reclamar el dominio de la tienda (se puede vincular con Search Console).
3. Configurar envío y devoluciones en la cuenta con los mismos valores que `politicas_comerciales`.
4. Crear una fuente de datos programada con `https://<dominio>/api/seo/merchant-feed.xml` (Vercel la reenvía al
   Core API, igual que el resto de `/api/*`), una vez al día.

## Pruebas

- `database/src/lib/seo.test.js`: JSON-LD de envío y devoluciones, y su omisión.
- `database/src/test/migrations.test.js` y `database/src/models/models.test.js`: validador de
  `politicas_comerciales`.
- `backend/test/seo.test.js`: sitemap, renders, canonical, 301, 404 y `/indexnow-key.txt` sin clave.
- `backend/test/merchantListing.test.js`: feed, JSON-LD con políticas, edición por el panel e IndexNow
  sin clave.
- `backend/test/indexNow.test.js`: avisos por prenda (también al publicar un borrador al editarlo), job
  y pedido pagado; tolerancia a cortes y rechazos.
- `backend/test/config.test.js`: `INDEXNOW_KEY` vacía equivale a no definirla; una clave inválida no arranca.
- `frontend/scripts/deployConfig.test.js`: reenvío de `/api/*`, `/sitemap.xml` y `/indexnow-key.txt` al Core API,
  `X-Robots-Tag` y `robots.txt` según `VERCEL_ENV`.

## Referencias

- [Datos estructurados de fichas de comerciante](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)
- [Especificación de datos de productos de Merchant Center](https://support.google.com/merchants/answer/7052112)
- [Envío en Merchant Center](https://support.google.com/merchants/answer/6324484)
- [Países admitidos por Merchant Center](https://support.google.com/merchants/answer/160637)
- [Políticas de devolución en Merchant Center](https://support.google.com/merchants/answer/13692890)
- [IndexNow en Bing](https://www.bing.com/indexnow/getstarted)
- [Formato RSS del feed](https://support.google.com/merchants/answer/160589)
- [Documentación de IndexNow](https://www.indexnow.org/documentation)

## Analítica del servidor: compra por GA4 Measurement Protocol

La compra (`purchase`) no la manda el navegador: la manda el Core API cuando el administrador pasa un
pedido a `pagado` (`PATCH /api/admin/pedidos/:codigo`), porque el pago se confirma fuera de la tienda
(PRD §2.2, TRD §4.5, RF-25, RNF-07).

**Dónde vive.** `EventoService.enviarCompra(pedido)` en `backend/src/services/EventoService.js`, llamado
por `PedidoService.cambiarEstado` después de confirmar la transacción. El endpoint
`https://www.google-analytics.com/mp/collect` es la constante `GA4_COLLECT_URL` de ese archivo.

**Configuración** (`backend/.env.example`, validada en `backend/src/config/env.js`):

| Variable | Uso |
|---|---|
| `GA4_MEASUREMENT_ID` | ID del flujo de datos web (`G-...`), el mismo que `VITE_GA4_MEASUREMENT_ID` |
| `GA4_API_SECRET` | Secreto de la API Measurement Protocol de ese flujo. Privado: no va al frontend, al repo ni a los logs |
| `GA4_TIMEOUT_MS` | Espera máxima a GA4; 3000 ms por defecto |

Sin `GA4_MEASUREMENT_ID` o `GA4_API_SECRET` no se envía nada.

**Cuándo se omite.** Si el pedido no tiene `ga_client_id` (el visitante no aceptó cookies, o GA4 no
llegó a cargar antes de enviar el pedido) la compra se omite sin error: Measurement Protocol exige el
`client_id` que generó la etiqueta de GA4 para unir el evento con la sesión del visitante.

**Payload.**

```json
{
  "client_id": "<pedido.ga_client_id>",
  "events": [{
    "name": "purchase",
    "params": {
      "transaction_id": "<pedido.codigo_orden>",
      "value": "<pedido.total>",
      "currency": "<CURRENCY_CODE>",
      "items": [{ "item_id": "<sku>", "item_name": "<titulo>", "price": "<precio_unitario>", "quantity": 1 }]
    }
  }]
}
```

`transaction_id` evita compras duplicadas en GA4 y `currency` es obligatoria cuando hay `value`. No
viajan el nombre, el teléfono ni el ID del cliente.

**Fallos.** El cambio a `pagado` nunca depende de GA4 (RNF-09). La petición se corta a los
`GA4_TIMEOUT_MS` con `AbortSignal.timeout`; un error de red, el corte o una respuesta no 2xx se
registran con `logger.warn` (solo el estado o el mensaje, nunca la URL, que lleva el `api_secret`) y el
pedido sigue. `mp/collect` responde 2xx aunque el evento sea inválido; para validar un payload se usa
`https://www.google-analytics.com/debug/mp/collect`, que devuelve `validationMessages`.

**Pruebas.** `backend/test/domainConfig.test.js` (payload, sin datos personales, 500, corte por
tiempo, secreto fuera del log) y `backend/test/orderPurchaseGa4.test.js` (el pedido pasa a `pagado` sin
`ga_client_id`, con GA4 respondiendo 500 y con GA4 sin responder), con `fetch` simulado.

Referencias: [Measurement Protocol (GA4)](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events),
[validación de eventos](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events),
[evento `purchase`](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#purchase).
