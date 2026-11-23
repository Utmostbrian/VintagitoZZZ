# Cómo contribuir

## Ramas (GitFlow simplificado, TRD §8)

- `main`: código estable de producción. Solo recibe cambios desde `dev` y **solo con permiso
  explícito del responsable del proyecto** para cada publicación. Nadie trabaja directo sobre `main`.
- `dev`: integra el trabajo (entorno `dev` de GitHub); de aquí se promueve a staging (entorno `Staging`).
- `feat/<modulo>`: una rama por unidad de trabajo, creada desde `dev` actualizado.
  Ejemplos: `feat/landing-p01`, `feat/panel-acceso`.

Todo entra a `dev` por pull request, con la integración continua en verde y revisión del Tech Lead.

## Mensajes de commit

Seguimos [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/), en español:

```
<tipo>(<alcance>): <descripción en imperativo, minúscula, sin punto final>

<cuerpo: qué cambia y POR QUÉ. Una línea en blanco después del título.
Explica las decisiones que no se ven en el código y su requisito (RF-xx, RNF-xx, TRD §x).>

<pie opcional: Refs #issue, BREAKING CHANGE: ...>
```

Tipos: `feat` (funcionalidad nueva), `fix` (corrección), `refactor` (sin cambiar comportamiento),
`test`, `docs`, `style` (formato), `chore` (mantenimiento), `ci`, `build`, `perf`.
Alcances habituales: `landing`, `catalogo`, `carrito`, `panel`, `mock`, `cloudinary`, `assets`, `ci`, `db`.

Ejemplo:

```
feat(carrito): retirar prendas no disponibles al abrir el carrito

El carrito consulta POST /api/productos/disponibilidad al abrirse y antes de enviar el
pedido, y retira las prendas reservadas o vendidas con un aviso que las nombra (RF-08).
Se eligió consultar al abrir y no en segundo plano para no gastar datos móviles.
```

Reglas: un commit por cambio lógico; título de 72 caracteres como máximo; nunca secretos ni
archivos `.env` con valores reales.

## Calidad de código

- Leer el módulo completo y sus llamadores antes de cambiarlo; reutilizar lo que ya existe.
- Cero valores fijos de negocio en el código: IDs, URLs, textos de negocio, precios y límites salen
  del API, de `seed/` (solo desarrollo y pruebas) o de variables `VITE_*` (`frontend/.env.example`).
- Identificadores en inglés y ASCII; textos visibles en español.
- Comentarios solo para explicar el porqué de una decisión.
- Toda pantalla nueva incluye estados de carga, vacío y error, y funciona con teclado.
- `npm run lint`, `npm test` y `npm run build` en verde antes de abrir el PR.
- Base de datos: todo cambio de colecciones o índices entra como migración nueva en
  `database/migrations/` (nunca editando una ya aplicada) y se documenta en `docs/BASE_DE_DATOS.md`.
  Solo se migran dev y staging; producción exige permiso explícito del responsable.
