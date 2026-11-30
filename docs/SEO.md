# SEO y analítica

Cada sección la mantiene una unidad distinta; se fusionan sin pisarse.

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
