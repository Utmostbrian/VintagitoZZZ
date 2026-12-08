# Base de datos

Implementa el modelo de datos del TRD v1.4 (§3) sobre MongoDB Atlas M0. Las colecciones, campos y
estados son los del TRD; este documento explica cómo se reflejan en el código, cómo se migra cada
entorno y qué cambió frente al TRD (detalle en [`CAMBIOS_PRD_TRD.md`](CAMBIOS_PRD_TRD.md)). El avance del área y
sus pendientes están en [`AVANCE_BASE_DE_DATOS.md`](AVANCE_BASE_DE_DATOS.md).

## Estructura (`database/`)

```
migrations/           Migraciones de migrate-mongo: colecciones, índices y taxonomías iniciales
scripts/              seed.js, create-admin.js, check-indexes.js (se ejecutan con npm run)
src/lib/              connection, env, constants, passwords, upsert, queryPlans
src/models/           Esquemas Mongoose, uno por dominio (product, order, customer, taxonomy...)
src/seed/             seedDatabase: carga seed/*.json en dev y staging
src/test/             memoryDb (replica set en memoria) y pruebas de las migraciones
```

`database/` es un workspace del monorepo (`@vintagitozzz/database`). El Core API (`backend/`) no abre
otra conexión ni declara modelos propios: `backend/src/server.js` llama a `connect` con su
`MONGODB_URI` y `MONGODB_DB`, `GET /health` usa `ping`, y los servicios importan los modelos de este
paquete. Seed, migraciones y primer administrador viven solo aquí; el Core API no tiene scripts
propios de seed ni de migración. `@vintagitozzz/database/testing` expone el replica set en memoria
para las pruebas.

```js
import { connect, Product, Order, Counter, hashPassword } from '@vintagitozzz/database';

await connect(); // MONGODB_URI y MONGODB_DB del entorno
const prendas = await Product.find({ estado_publicacion: 'publicada' }).sort({ fecha_publicacion: -1, sku: 1 });
```

## Entornos (dev y staging; producción con permiso)

El trabajo diario va en dev y staging. Los scripts tratan como producción toda base que no termine en
`_dev`, `_staging` o `_test`, y cualquier base cuando `NODE_ENV=production`. Llegar a producción
exige permiso explícito del responsable del proyecto, igual que `main` (ver `ARQUITECTURA.md`).

| Script | Base de producción |
|---|---|
| `migrate`, `seed`, `admin:create` | Bloqueada salvo que `ALLOW_PRODUCTION_DB` sea **exactamente** igual a `MONGODB_DB` (sin espacios ni cambio de mayúsculas). Un valor vacío, `true` o el nombre de otra base sigue bloqueando |
| `seed:sintetico` y `seed:sintetico:limpiar` | Bloqueada siempre, con o sin `ALLOW_PRODUCTION_DB` |

En producción `seed` carga solo `seed/catalog.json` (con el precio de compra vacío) y `seed/site.json`. Los usuarios, pedidos, clientes y costos de `seed/*.dev.json` son sintéticos y no se cargan. El admin se crea con `admin:create`.

`ALLOW_PRODUCTION_DB` no se guarda en `.env` ni en el entorno de la terminal: se pasa en línea solo en
el comando que lo necesita, para que una corrida posterior no caiga en producción por accidente:

```bash
DB_ENV_FILE=.env.production ALLOW_PRODUCTION_DB=<valor_de_MONGODB_DB> npm run db:migrate   # bash
```

`npm run db:seed` en producción carga también los pedidos, costos y usuarios sintéticos de `seed/`;
el arranque de producción normal es `db:migrate` → `db:admin:create` → `db:indexes:check`.

Las dos bases viven en el cluster que ya tenía la organización:

| Elemento | Valor |
|---|---|
| Organización | `Brian's Org` (`6aff1a5cf7005d426cc8769e`) |
| Proyecto | `Project 0` (`6aff1a5cf7005d426cc877c8`) |
| Cluster | `vintagitoZZZ`, M0, MongoDB 8.0, AWS `sa-east-1` (São Paulo) |
| Host | `vintagitozzz.zhg4mhi.mongodb.net` |

| Entorno | Base | Usuario de base de datos | Archivo local |
|---|---|---|---|
| Desarrollo | `vintagitozzz_dev` | `vtz_dev_app` (`readWrite@vintagitozzz_dev`) | `database/.env` |
| Pruebas (staging) | `vintagitozzz_staging` | `vtz_staging_app` (`readWrite@vintagitozzz_staging`) | `database/.env.staging` |

- Cada usuario solo lee y escribe su propia base: `vtz_dev_app` no puede abrir staging.
- El usuario `ybeizagao_db_user` (`atlasAdmin`) es del dueño y no lo usa ningún script.
- La lista de acceso tiene la IP de quien creó el cluster. Cada integrante agrega la suya
  (Network Access). Render Free no tiene IP de salida fija: cuando el Core API se despliegue en
  staging hay que admitir `0.0.0.0/0`, y la protección queda en los usuarios por base.
- São Paulo es la región de AWS más cercana a Bolivia; Render no tiene región en Sudamérica, así que
  el Core API en Render suma la latencia entre regiones en cada consulta.

### Acceso al proyecto en Atlas

| Integrante | Rol en `Project 0` | Puede |
|---|---|---|
| Brian Serrudo (`ybeizagao@gmail.com`) | Organization Owner, Project Owner | Todo |
| Alejandro Salvatierra | Project Owner | Usuarios de base, lista de IPs, cluster y datos |
| Jose Maria Ayreyu | Project Data Access Read/Write | Ver el cluster y leer o escribir datos; no cambia red ni usuarios |

Las credenciales de `vtz_dev_app` y `vtz_staging_app` se comparten por un canal privado, nunca en el
repositorio ni en un issue.

## Configuración

`database/.env` para dev y `database/.env.staging` para staging (no se versionan; copias de
[`database/.env.example`](../database/.env.example)):

| Variable | Uso |
|---|---|
| `MONGODB_URI` | Cadena `mongodb+srv://` del cluster con el usuario del entorno, sin nombre de base |
| `MONGODB_DB` | `vintagitozzz_dev` o `vintagitozzz_staging` |
| `ALLOW_PRODUCTION_DB` | Solo en línea en el comando: igual a `MONGODB_DB` habilita una base de producción en `migrate`, `seed` y `admin:create` (ver [Entornos](#entornos-dev-y-staging-producción-con-permiso)) |
| `SEED_USER_PASSWORD` | Contraseña de los usuarios sintéticos de `seed/users.dev.json` (mínimo 12) |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Primer administrador del panel |

Los scripts leen `.env` salvo que `DB_ENV_FILE` indique otro archivo. Sin archivo, las variables
llegan del entorno (CI y Render). El Core API tiene su propio `backend/.env` con `MONGODB_URI` y
`MONGODB_DB`; deben apuntar a la base que se migró aquí.

**MongoDB local.** Sirve para desarrollo en lugar de Atlas, pero debe correr como replica set (aunque
sea de un nodo), porque la reserva de un pedido usa transacciones: `mongod --replSet rs0` y
`rs.initiate()` en `mongosh`, con `MONGODB_URI=mongodb://127.0.0.1:27017/?replicaSet=rs0`.

## Comandos

Desde la raíz del monorepo (Node 26, `.nvmrc`):

| Comando | Qué hace |
|---|---|
| `npm run db:migrate` | Aplica las migraciones pendientes del entorno de `MONGODB_DB` |
| `npm run db:migrate:status` | Lista las migraciones aplicadas y pendientes |
| `npm run db:seed` | Carga prendas, pedidos sintéticos, landing y usuarios de `seed/` |
| `npm run db:admin:create` | Crea el primer administrador si no existe |
| `npm run db:indexes:check` | Ejecuta `explain` sobre las consultas de referencia y falla si hay COLLSCAN o SORT |
| `npm run test --workspace database` | Pruebas con un replica set en memoria (no toca Atlas) |

Orden para un entorno nuevo: `db:migrate` → `db:admin:create` → `db:seed` → `db:indexes:check`.

Para staging se antepone el archivo del entorno:

```bash
DB_ENV_FILE=.env.staging npm run db:migrate          # bash
$env:DB_ENV_FILE='.env.staging'; npm run db:migrate  # PowerShell
```

## Migraciones

- Herramienta: [migrate-mongo](https://www.npmjs.com/package/migrate-mongo). La colección `changelog`
  registra qué migraciones corrieron en cada base; `changelog_lock` impide dos ejecuciones a la vez.
- **Las migraciones son las dueñas de las colecciones y los índices.** Mongoose arranca con
  `autoIndex` y `autoCreate` apagados para no crear ni borrar índices por su cuenta.
- Cada migración se puede correr más de una vez sin efectos (TRD §8): crea solo lo que falta e
  inserta con `$setOnInsert`, así que nunca pisa lo que el administrador editó desde el panel.
- En la v1.x solo se agregan colecciones, campos e índices; el código anterior sigue funcionando.
- `down` quita índices o datos iniciales sin uso, nunca colecciones con datos reales.
- Una migración nueva: `npm run migrate:create --workspace database -- <descripcion-en-espanol>`.

| Migración | Contenido |
|---|---|
| `20261123120000-crear-colecciones-e-indices` | Las 16 colecciones y sus índices |
| `20261123120100-cargar-estilos-colecciones-y-tipos` | Estilos, colecciones y tipos de `seed/catalog.json` (cambio 6) |
| `20261123190000-indice-gastos-de-documentos` | Índice `expenses_by_date` para los gastos del reporte de Finanzas (cambio 14) |
| `20261124120000-portadas-de-colecciones` | Portada de cada colección con la foto del banner de su wireframe, solo donde está vacía (cambio 38) |

**Estado en Atlas (23/11/2026, 15:00):** las tres primeras migraciones están aplicadas en
`vintagitozzz_dev` y `vintagitozzz_staging` (`npm run db:migrate:status`), y `npm run db:indexes:check`
pasa las 13 consultas de referencia en las dos bases. `20261124120000-portadas-de-colecciones` es
posterior a esa verificación: su estado en Atlas no está registrado aquí, se comprueba con
`npm run db:migrate:status`.

## Colecciones

Nombres en inglés y campos en español (TRD §3). Todas llevan `createdAt` y `updatedAt`.

| Colección | Modelo | Notas |
|---|---|---|
| `users` | `User` | `password_hash` con `select: false` |
| `password_resets` | `PasswordReset` | Código de recuperación hasheado; TTL en `expira_en` (cambio 8) |
| `refresh_tokens` | `RefreshToken` | SHA-256 del token, rotación; TTL en `expira_en` (cambio 8) |
| `styles`, `collections`, `garment_types` | `Style`, `Coleccion`, `GarmentType` | `slugs_previos` para redirigir tras renombrar |
| `products` | `Product` | `slug` propio (cambio 9); `costo` con `select: false` |
| `customers` | `Customer` | Solo nombre, teléfono y consentimiento (RNF-07) |
| `orders` | `Order` | `idempotency_key` ausente en ventas importadas (cambio 10) |
| `documents` | `BusinessDocument` | public_id de Cloudinary `authenticated`; `monto` (> 0) y `categoria` en los gastos (cambio 14) |
| `events` | `Event` | TTL de 400 días sobre `createdAt` |
| `social_posts`, `social_links` | `SocialPost`, `SocialLink` | `social_links` suma `usuario` y `lema` del wireframe |
| `site_content` | `SiteContent` | Un documento por bloque; listas en `items` (cambio 11) |
| `forecasts` | `Forecast` | Un documento por entrenamiento |
| `counters` | `Counter` | `Counter.next('orden-2026', { session })` con `$inc` atómico |

Campos que solo ve un administrador (TRD §5): `products.costo` y `users.password_hash` no salen en
ninguna consulta salvo que el servicio los pida con `select('+costo')` o `select('+password_hash')`.

## Índices

Los define [`migrations/20261123120000-crear-colecciones-e-indices.js`](../database/migrations/20261123120000-crear-colecciones-e-indices.js);
`expenses_by_date` llega con [`20261123190000-indice-gastos-de-documentos.js`](../database/migrations/20261123190000-indice-gastos-de-documentos.js).
Siguen la regla ESR (igualdad, orden, rango) y el orden del catálogo que usa el frontend: `novedad`
es `{ fecha_publicacion: -1, sku: 1 }` y `precio` es `{ precio: ±1, sku: ±1 }`, con el SKU como desempate.

| Colección | Índice | Uso |
|---|---|---|
| `products` | `catalog_newest` `{ estado_publicacion, estado_stock, fecha_publicacion: -1, sku }` | Catálogo sin filtros por novedad (cambio 12) |
| `products` | `catalog_price` `{ estado_publicacion, estado_stock, precio, sku }` | Orden por precio en ambos sentidos (cambio 12) |
| `products` | `catalog_style` | Estilo con rango de precio |
| `products` | `catalog_collection` | Listado por colección |
| `products` | `catalog_type_size` | Filtros por tipo y talla |
| `products` | `text_search` (español, título con peso 3) | Búsqueda por texto (RF-03) |
| `products` | `expired_reservations`, `scheduled_publication` (parciales) | Jobs por minuto |
| `products` | `featured` (parcial) | Destacados en su orden manual |
| `orders` | `inbox`, `customer`, `paid_at` | Bandeja, ficha del cliente y reportes por periodo |
| `orders` | `idempotency_unique` (único parcial) | Idempotency-Key solo en pedidos web |
| `documents` | `expenses_by_date` (parcial, `monto > 0`) | Gastos por período del reporte de Finanzas |
| `password_resets`, `refresh_tokens`, `events` | TTL | Borrado automático de lo vencido |

Para que la consulta use el índice, el servicio debe ordenar exactamente como dice la tabla: por
ejemplo `precio_desc` es `{ precio: -1, sku: -1 }` y no `{ precio: -1, sku: 1 }`.

**Verificación.** [`src/lib/queryPlans.js`](../database/src/lib/queryPlans.js) lista las consultas de
referencia del catálogo, los jobs y el panel. La prueba `queryPlans.test.js` las ejecuta con `explain`
sobre 2.000 prendas sintéticas (TRD §7) y `npm run db:indexes:check` hace lo mismo sobre Atlas. Ninguna
puede tener COLLSCAN ni SORT en memoria. La búsqueda por texto queda fuera de la regla del SORT
porque un índice de texto no sirve para ordenar.

## Datos semilla

- Las migraciones cargan en todos los entornos solo las taxonomías decididas (cambio 6).
- `npm run db:seed` carga en dev y staging lo demás de `seed/`: 35 prendas del inventario real,
  12 clientes y 16 pedidos **sintéticos**, contenido de la landing, perfiles, publicaciones y los dos
  usuarios de prueba. Deja cada prenda vendida o reservada según su pedido, como el mock del frontend.
- Las prendas publicadas del seed llevan `fecha_publicacion` fija (1 de octubre de 2026) para que días
  hasta la venta y antigüedad den lo mismo en cada carga.
- El contador `orden-2026` continúa después del último código cargado.
- `seed/documents.dev.json` (gastos sintéticos de Finanzas) solo alimenta el mock del frontend: sus
  documentos no traen `cloudinary_public_id`, que el modelo exige, así que `db:seed` no los carga.

## Contraseñas

`src/lib/passwords.js` concentra el hash para que el seed, el primer administrador y `AuthService`
usen lo mismo: argon2id para contraseñas y para el código de recuperación de 6 dígitos, y SHA-256
para el refresh token (debe ser determinista para buscarlo por índice único). La política de contraseña
(`MIN_PASSWORD_LENGTH`, 12, e `isStrongPassword`) vive en `src/lib/passwordPolicy.js`, sin dependencias.
La aplican el seed, el primer administrador, el Core API y el panel, con el mismo `PASSWORD_POLICY_MESSAGE`
(el panel la importa por `@vintagitozzz/database/password-policy`). Los catálogos y límites del dominio de
`src/lib/constants.js` y los KPI del dashboard (`src/lib/dashboardKpis.js`) también se exponen por subpath
(`/constants`, `/dashboard-kpis`) para que el mock del panel use la misma fuente que el Core API.

## Pruebas

`mongodb-memory-server` levanta un replica set en memoria (como Atlas M0, con transacciones). Cubren:
migraciones completas e idempotentes, índice único parcial de idempotencia, validaciones de los
modelos, carga del seed dos veces sin duplicados, contador de pedidos, bloqueo de producción (con y sin `ALLOW_PRODUCTION_DB`) y los
planes de consulta. El primer arranque descarga el binario de `mongod`. Las pruebas del Core API
(`npm run test --workspace backend`) usan el mismo mecanismo.
