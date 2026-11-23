# Cambios propuestos al PRD y al TRD (sobre la v1.4)

Este documento junta los cambios que salieron durante la construcción del frontend y que deben
pasar a la próxima versión del PRD y del TRD. Cada cambio indica la sección afectada, qué dice hoy
el documento, qué se propone y por qué. Hasta que el equipo los apruebe, el código sigue lo que
está escrito aquí.

| # | Documento y sección | Cambio | Estado |
|---|---|---|---|
| 1 | TRD §4 (contratos de API) | Endpoints del panel que piden los wireframes y no están en el TRD | Implementado en el mock |
| 2 | TRD §4 y §8, PRD (recuperar contraseña) | Envío del código de recuperación por correo con Brevo | Propuesto |
| 3 | PRD P-01 (portada) | «Algunos de Nuestros Favoritos» y la franja de marcas como carruseles en loop | Implementado |
| 4 | TRD §8 (control de versiones) | Rama de integración `dev` en lugar de `develop` | Aplicado en el repositorio |
| 5 | PRD (inventario) y TRD (modelo `products`) | Datos que no venían en el inventario del cliente | Pendiente del cliente |
| 6 | PRD (pendiente «Nombres de estilos, colecciones y tipos de prenda») y TRD §3 (`estilos`) | Las colecciones son las de los wireframes | Decidido el 23/11/2026 |
| 7 | PRD y TRD en lo que los wireframes no dibujan | Solo existe la interfaz de los wireframes | Decidido el 23/11/2026 |
| 8 | TRD §3 (`documents`, `orders`) y §4 (pedidos, clientes, reportes, importación) | Contratos que necesita P-11 Finanzas | Implementado en el mock |

## 1. Endpoints adicionales del panel

**Hoy:** el TRD v1.4 no lista endpoints para recuperar la contraseña, editar el perfil, guardar
«Mi página» ni subir fotos de una prenda, aunque los wireframes del panel tienen esas pantallas.

**Propuesta:** incorporar al TRD §4 el contrato de
[`docs/api/openapi-panel-adicional.yaml`](api/openapi-panel-adicional.yaml):

- `POST /api/auth/recuperar`, `POST /api/auth/recuperar/verificar`, `POST /api/auth/recuperar/cambiar`
- `PATCH /api/auth/perfil`
- `PATCH /api/admin/sitio`
- `POST /api/admin/productos/imagenes`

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

Si más adelante el negocio quiere SMS, el mismo contrato admite cambiar el canal en el servidor,
con el costo por mensaje de cualquiera de los proveedores de la tabla.

## 3. Carruseles en loop en la portada

**Hoy:** el PRD describe «Algunos de Nuestros Favoritos» como una sección de destacados y la franja
de marcas como un listado, sin movimiento.

**Propuesta:**

- **Favoritos:** carrusel en abanico como en el wireframe Home, que avanza solo y vuelve a la
  primera prenda después de la última. Tocar una tarjeta lateral la trae al centro; la central abre
  la ficha. Se detiene con el puntero o el foco dentro y tiene un botón de pausa y reanudar
  (WCAG 2.2.2). Con «reducir movimiento» arranca en pausa.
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
| Y2K | Solo como filtro del catálogo (wireframe Catálogo); no tiene página ni tarjeta en la portada |

El chip «Henley» del wireframe Ventana emergente no es una colección: en el wireframe del catálogo
ese lugar lo ocupa Vintage, y henley es un tipo de prenda del inventario (ver el cambio 5).

**Propuesta:**

- **PRD:** reemplazar el pendiente «Nombres de estilos, colecciones y tipos de prenda» por esta
  lista. El panel sigue permitiendo crear y renombrar estilos y colecciones (RF-16).
- **TRD §3:** los datos iniciales de `estilos` son estos cinco; `seed/catalog.json` ya los trae y
  `colecciones_portada` de `seed/site.json` lista las cuatro de la portada en el orden del wireframe
  (Streetwear, Deportivos, Vintage, Old Money).

## 7. Solo existe la interfaz de los wireframes

**Decisión del responsable (23/11/2026, regla obligatoria):** no se crean pantallas, ventanas
emergentes, desplegables ni estados visuales que no estén en los wireframes, no queda nada sin uso,
y medidas, posiciones, rotaciones y recortes son los del SVG de cada wireframe. Lo que el PRD o el
TRD piden y los wireframes no dibujan sale de la interfaz:

| Pieza que se quita | Lo pedía | Qué queda |
|---|---|---|
| Aviso de cookies | TRD §5 (analítica tras consentimiento) | Sin GA4. Los eventos propios (`POST /api/eventos`) se envían sin cookies ni identificadores del dispositivo, así que no necesitan aviso. |
| Panel lateral «Filtros» (talla, precio y otros) | PRD RF-05 | Los filtros del wireframe Catálogo: desplegable «Categorías» (tipo de prenda) y chips de colección. |
| Página índice `/colecciones` | Navegación por estilo (PRD) | El enlace «Colecciones» del menú lleva a «Nuestras Colecciones» de la portada; cada colección conserva su página. |
| Página 404 | Sin requisito | Una ruta desconocida redirige a la portada. |
| `/dev/ui-kit` | Herramienta interna | Se borra. |
| Menú desplegable móvil del sitio y del panel | RNF-03 | Los mismos elementos del wireframe se reacomodan en el ancho del celular, sin piezas nuevas. |
| Avisos flotantes (toasts) | Sin requisito | La confirmación es la que dibuja el wireframe (por ejemplo «Ventana guardar» en Mi página o el contador del carrito). |
| Esqueletos de carga y bloques de error con ilustración | TRD §7 (arranque en frío) | Una línea de texto con la tipografía del wireframe mientras carga o si falla. |
| Aviso visible de prenda que dejó de estar disponible y de prenda agregada desde «Prendas que te pueden interesar» | PRD RF-08 y RF-11 («la pantalla nombra la prenda perdida»), RNF-04 | La prenda sale de la lista y el contador cambia; el texto del aviso se anuncia al lector de pantalla (`role="status"`). |

**Propuesta:** el PRD retira esos requisitos de la interfaz o el equipo UI los dibuja; si se dibujan,
se construyen tal cual.

El paso de datos del pedido (nombre, teléfono y aviso de privacidad) y la confirmación con el enlace de
WhatsApp no están dibujados, pero sin ellos no hay pedido (RF-09). Se conservan dentro de la
tarjeta «Producto» y del ticket del wireframe CARRITO, con sus medidas, hasta que el equipo UI los dibuje.

## 8. Contratos de Finanzas (P-11 y RF-18 a RF-22)

**Hoy:** el TRD lista los endpoints de pedidos, clientes, documentos, reportes e importación, pero
no define de dónde salen los gastos, qué devuelve el reporte que alimenta los KPIs y el gráfico del
wireframe, ni cómo sabe el panel qué transiciones de un pedido son válidas.

**Propuesta** (contrato en [`docs/api/openapi-panel-adicional.yaml`](api/openapi-panel-adicional.yaml)):

- `documents` suma `monto` y `categoria`: los gastos del reporte son los documentos con monto.
- Nuevo reporte `finanzas` con KPIs y su período anterior, serie semanal y gastos por categoría.
- `GET /api/admin/pedidos` devuelve `siguientes_estados` y `reserva_extensible`; el servidor sigue
  siendo quien valida (409 ante una transición inválida).
- `PATCH /api/admin/pedidos/:codigo` acepta `{ extender_reserva: true }`.
- Ventas agrupables por día, semana o mes (`agrupar`).
- CSV con BOM UTF-8 y separador «;», que Excel en español abre sin pasos extra.
- Importación con columnas `fecha, titulo, estilo, tipo, precio, costo` y resultado por fila.

**Por qué:** sin estos campos el wireframe de Finanzas no se puede llenar con datos del servidor, y
el panel tendría que copiar reglas de negocio (máquina de estados, cálculo de gastos).

## Fuentes consultadas (22/11/2026)

- [phone.email: Free OTP API](https://www.phone.email/blog/free-sms-otp-verification-api) y [precios](https://www.phone.email/pricing)
- [Firebase: límites de Authentication](https://firebase.google.com/docs/auth/limits)
- [Message Central: precios de verificación por SMS](https://www.messagecentral.com/es-es/product/verify-now/pricing), [D7 Networks: Bolivia](https://d7networks.com/sms/bolivia/), [Prelude: Bolivia](https://prelude.so/countries/bo)
- [Meta: precios de la plataforma de WhatsApp Business](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [Telegram Gateway](https://core.telegram.org/gateway)
- [Brevo: API de correo](https://www.brevo.com/features/email-api/) y [servidor SMTP gratuito](https://www.brevo.com/free-smtp-server)
