# Avance de la base de datos

Estado del área de base de datos de VintagitoZZZ (MongoDB Atlas), a cargo de **Alejandro
Salvatierra** según el PRD v1.4. Junta lo que pide el PRD y el TRD, lo que ya está hecho y
verificado en Atlas, las decisiones tomadas y lo que falta, para que el equipo siga trabajando sobre
el mismo punto de partida. El detalle técnico (modelos, índices, comandos) está en
[`BASE_DE_DATOS.md`](BASE_DE_DATOS.md) y el registro de cada vuelta en [`BITACORA.md`](BITACORA.md).

> **Regla del área:** se trabaja solo en `vintagitozzz_dev` y `vintagitozzz_staging`. Producción no
> existe y no se crea ni se toca sin permiso explícito del responsable del proyecto (cambio 13 de
> [`CAMBIOS_PRD_TRD.md`](CAMBIOS_PRD_TRD.md)). Lo mismo vale para la rama `main`. Desde el 07/12/2026,
> `migrate`, `seed` y `admin:create` pueden arrancar esa base solo con `ALLOW_PRODUCTION_DB` igual a
> `MONGODB_DB`; los datos sintéticos siguen bloqueados en producción ([`BASE_DE_DATOS.md`](BASE_DE_DATOS.md#entornos-dev-y-staging-producción-con-permiso)).

## Contenido

- [Qué le toca al área](#qué-le-toca-al-área)
- [Estado al 23/11/2026](#estado-al-23112026)
- [Qué hay en Atlas](#qué-hay-en-atlas)
- [Cómo se verificó](#cómo-se-verificó)
- [Trabajo realizado](#trabajo-realizado)
- [Decisiones que cambian el TRD](#decisiones-que-cambian-el-trd)
- [Pendientes](#pendientes)
- [Cómo seguir trabajando](#cómo-seguir-trabajando)

## Qué le toca al área

Tareas que el PRD v1.4 («Planificación») asigna a base de datos:

| Bloque | Fechas | Tarea |
|---|---|---|
| Desarrollo, bloque 1 | 23 al 26/11/2026 | Esquemas, índices y datos de prueba en MongoDB Atlas M0 |
| Desarrollo, bloque 2 | 27 al 30/11/2026 | Consultas de reportes y respaldos |
| Pruebas y lanzamiento | 01 y 02/12/2026 | Prueba de restauración del respaldo |

Requisitos que el área sostiene: RNF-07 (sin datos personales de más), RNF-08 (respaldo diario con
retención de 7 días y prueba de restauración) y el modelo de datos del TRD v1.4 §3 con la regla de
índices sin COLLSCAN ni SORT en memoria.

## Estado al 23/11/2026

| Tarea | Estado | Evidencia |
|---|---|---|
| Esquemas (modelos Mongoose) | ✅ Hecho | 16 colecciones del TRD más `password_resets` y `refresh_tokens` (cambio 8), en `database/src/models/` |
| Índices | ✅ Hecho | Creados en dev y staging; `npm run db:indexes:check` pasa las 13 consultas de referencia |
| Datos de prueba en Atlas | ✅ Hecho | Seed cargado en dev y staging |
| Migraciones | ✅ Hecho | 3 de 3 aplicadas en las dos bases (`npm run db:migrate:status`) |
| Consultas de reportes | ⏳ Pendiente (bloque 2) | Hoy solo existen las consultas de referencia de `queryPlans.js` |
| Respaldo diario (`mongodump`) | ⏳ Pendiente (bloque 2) | No hay job en `.github/workflows/` |
| Prueba de restauración | ⏳ Pendiente (02/12) | Depende del respaldo |

**Avance estimado del área: ~55 %.** El bloque 1 está completo tres días antes de su fecha; el
bloque 2 empieza el 27/11. La cifra pondera cada tarea por su tamaño (bloque 1 ≈ 55 %, reportes ≈
20 %, respaldo ≈ 15 %, restauración ≈ 10 %) y es una referencia, no una medición del PRD.

## Qué hay en Atlas

| Elemento | Valor |
|---|---|
| Organización y proyecto | `Brian's Org`, `Project 0` |
| Cluster | `vintagitoZZZ`, M0, MongoDB 8.0, AWS `sa-east-1` (São Paulo), replica set |
| Bases | `vintagitozzz_dev` y `vintagitozzz_staging` (producción no existe) |
| Usuarios de la app | `vtz_dev_app` y `vtz_staging_app`, cada uno con `readWrite` solo sobre su base |
| Lista de acceso | La IP de quien creó el cluster; cada integrante agrega la suya |

Contenido de cada base (dev y staging son iguales):

| Colección | Documentos | Origen |
|---|---|---|
| `styles`, `collections`, `garment_types` | 5, 5 y 5 | Migración de taxonomías (cambio 6) |
| `products` | 35 (17 disponibles, 5 reservadas, 13 vendidas) | Seed, inventario real del cliente |
| `customers`, `orders` | 12 y 16 | Seed **sintético** |
| `site_content`, `social_links`, `social_posts` | 6, 2 y 5 | Seed de la landing |
| `users` | 2 (admin y curador de prueba) | Seed **sintético** |
| `counters` | 1 (`orden-2026` en 816) | Seed |
| `password_resets`, `refresh_tokens`, `documents`, `events`, `forecasts` | 0 | Se llenan cuando el Core API las use (inicio de sesión, recuperación, subida de documentos, eventos, predicciones) |
| `changelog`, `changelog_lock` | 3 y 0 | Control de migrate-mongo |

Migraciones aplicadas en las dos bases:

| Migración | Contenido |
|---|---|
| `20261123120000-crear-colecciones-e-indices` | Las 16 colecciones y sus índices |
| `20261123120100-cargar-estilos-colecciones-y-tipos` | Estilos, colecciones y tipos decididos (cambio 6) |
| `20261123190000-indice-gastos-de-documentos` | Índice `expenses_by_date` para los gastos de Finanzas (cambio 14) |

## Cómo se verificó

Verificación del 23/11/2026 con Atlas CLI, `mongosh` y los scripts del repositorio, conectando con
los usuarios de la app (no con el administrador):

| Qué | Cómo | Resultado |
|---|---|---|
| Cluster activo | `atlas clusters list` | `IDLE`, M0, MongoDB 8.0.39 |
| Usuarios y permisos | `atlas dbusers list` | Cada usuario solo tiene `readWrite` sobre su base |
| Aislamiento entre bases | Leer staging con el usuario de dev, y al revés | Rechazado en los dos sentidos |
| Colecciones e índices | Comparar `listCollections` e `indexes()` con la migración | No falta ninguna colección ni índice |
| Migraciones | `npm run db:migrate:status` (con `DB_ENV_FILE=.env.staging` para staging) | Todas aplicadas, sin pendientes ni bloqueos |
| Uso de índices | `npm run db:indexes:check` | 13 de 13 consultas sin COLLSCAN ni SORT |
| Código | `npm run lint` y `npm run test --workspace database` | Sin errores; 21 pruebas en verde |

## Trabajo realizado

| Fecha | Qué | Dónde |
|---|---|---|
| 23/11 | Workspace `database/` con conexión única, modelos y bloqueo de producción | PR #15 |
| 23/11 | Migraciones de colecciones, índices y taxonomías; seed de desarrollo; primer administrador; verificación de índices | PR #15 |
| 23/11 | Job `database` en la integración continua (lint y pruebas con replica set en memoria) | PR #15 |
| 23/11 | Bases dev y staging en Atlas con usuarios separados; migraciones y seed aplicados | Atlas |
| 23/11 | Fusión de #15 y de los demás PR abiertos en `dev` | Ver [`BITACORA.md`](BITACORA.md) |
| 23/11 | `monto` y `categoria` en `documents`, con índice de gastos, al integrar Finanzas (#10) | `dev`, migración `20261123190000` |
| 24/11 | Migración `20261124120000-portadas-de-colecciones` (portada de cada colección, cambio 38) | `dev` |
| 24/11 | El Core API pasa a usar los modelos de `@vintagitozzz/database` y se borran sus modelos, `config/database.js` y `src/scripts` (seed, migración y primer administrador); el seed y las migraciones quedan solo en `database/` | PR #47 |

Por qué el último punto: el contrato de Finanzas envía `monto` y `categoria` al subir un documento.
Sin esos campos en el modelo, Mongoose los descartaba en silencio y el reporte de gastos no habría
tenido datos.

## Decisiones que cambian el TRD

Propuestas en [`CAMBIOS_PRD_TRD.md`](CAMBIOS_PRD_TRD.md); falta que el equipo las apruebe para la
próxima versión del TRD:

| # | Cambio | Estado |
|---|---|---|
| 8 | Colecciones `password_resets` y `refresh_tokens` con TTL | Implementado |
| 9 | `products.slug` único | Implementado |
| 10 | Índice único **parcial** de `idempotency_key` (las ventas importadas no traen clave) | Implementado |
| 11 | Campos de `site_content`, `social_links` y `social_posts` que usa el frontend | Implementado |
| 12 | Índices del catálogo sin filtros y por precio, con el SKU como desempate | Implementado |
| 13 | Solo dev y staging en Atlas; producción bloqueada salvo `ALLOW_PRODUCTION_DB` igual a `MONGODB_DB` en `migrate`, `seed` y `admin:create` (sintéticos siempre bloqueados) | Decidido el 23/11/2026; flag agregado el 07/12/2026 |
| 14 | `monto` y `categoria` en `documents` para el reporte de Finanzas | Implementado |

## Pendientes

| Pendiente | Origen | Fecha | Notas |
|---|---|---|---|
| Respaldo diario cifrado con retención de 7 días | PRD RNF-08, TRD §8 | Bloque 2 | Job programado en GitHub Actions con `mongodump --archive --gzip` sobre staging; el M0 no trae respaldos gestionados |
| Prueba de restauración en staging | TRD §8 | Antes del 02/12 | «Un respaldo que nunca se restauró no está verificado» |
| Consultas de reportes para el Core API | PRD, bloque 2 | 27 al 30/11 | Deben entrar en `queryPlans.js` para verificar sus índices |
| Primer administrador real | TRD §5 | Al recibir el correo del dueño | `npm run db:admin:create`; hoy solo hay usuarios de prueba |
| IP de cada integrante en Atlas | `BASE_DE_DATOS.md` | Ya | Network Access del proyecto |
| Acceso desde Render | TRD §8 | Al desplegar el Core API | Render Free no tiene IP fija: hay que admitir `0.0.0.0/0` |
| Cargar los gastos sintéticos de Finanzas | Cambio 14 | Opcional | `seed/documents.dev.json` no trae `cloudinary_public_id`, que el modelo exige |
| Aprobar los cambios 8 a 14 | `CAMBIOS_PRD_TRD.md` | Próxima versión del TRD | Revisión del equipo |
| Comprobar `20261124120000-portadas-de-colecciones` en dev y staging | `BASE_DE_DATOS.md` | Ya | `npm run db:migrate:status` en cada base; la verificación de este documento es del 23/11 |
| Ventas importadas con `idempotency_key` | Cambio 10 | Por decidir | `ReporteService.importarVentas` (Core API) asigna una clave `import-…`; el cambio 10 deja el campo ausente en esas ventas |
| Alinear el mínimo de contraseña | `docs/api/openapi-panel-adicional.yaml` | Resuelto (v1.4.1) | 12 caracteres con mayúscula y minúscula en `database/`, Core API, panel, mock y contrato |

## Cómo seguir trabajando

1. Pedir al responsable las credenciales de `vtz_dev_app` y `vtz_staging_app` por un canal privado
   (nunca en el repositorio ni en un issue) y agregar la IP propia en Network Access de Atlas.
2. Usar Node 26 o superior (`nvm use`, según `.nvmrc`) e instalar con `npm ci` desde la raíz.
3. Copiar `database/.env.example` como `database/.env` (dev) y `database/.env.staging` (staging).
4. Comprobar el estado: `npm run db:migrate:status` y `npm run db:indexes:check`.
5. Crear una rama `feat/<modulo>` desde `dev`, por ejemplo `feat/respaldos-db`, y abrir el pull
   request hacia `dev` con la integración en verde (ver [`CONTRIBUTING.md`](CONTRIBUTING.md)).
6. Todo cambio de esquema va en una migración nueva (`npm run migrate:create --workspace database --
   <descripcion-en-espanol>`) que se pueda correr más de una vez y que solo agregue campos o índices.
7. Probar primero en dev, después en staging (`DB_ENV_FILE=.env.staging`), y registrar el resultado
   en [`BITACORA.md`](BITACORA.md) y en este documento.
