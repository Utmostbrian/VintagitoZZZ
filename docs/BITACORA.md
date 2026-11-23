# Bitácora del flujo de agentes

Registro de cada vuelta del flujo (entendimiento, construcción, limpieza, ciberseguridad, QA y CI/CD hasta `dev`). Producción queda fuera: solo se toca con autorización explícita del responsable, que no se ha dado.

Los reportes completos de seguridad y QA están publicados como comentarios en cada PR.

## Estado al 23/11/2026, 14:40

| Unidad | PR | Rama | Estado |
|---|---|---|---|
| Acceso al panel (P-08) | #3 | feat/panel-acceso | Fusionado en `dev` |
| Catálogo y colecciones (P-02, P-03) | #5 | feat/catalogo-p02-p03 | Fusionado en `dev` |
| Inicio del panel (P-09) | #6 | feat/panel-dashboard | Fusionado en `dev` |
| Gato asomándose | #11 | feat/asset-gato-asomandose | Fusionado en `dev` |
| Huella de cierre y favicon | #12 | feat/cierre-huella-favicon | Fusionado en `dev` |
| Carrito y pedido | #4 | feat/carrito-pedido | Fusionado en `dev` |
| Barra superior y acceso del panel | #13 | fix/panel-barra-superior | Fusionado en `dev` (`e29ada8`) |
| Portada y Acerca de | #2 | feat/landing-p01 | Construido en verde; falta limpieza, seguridad y QA |
| Tienda (catálogo, colecciones, ficha, barra, pie, 404) | #14 | fix/tienda-fidelidad | 1 hallazgo medium abierto |
| Inventario | #7 | feat/panel-inventario | 1 hallazgo high abierto |
| Chat IA y Redes | #8 | feat/panel-chat-redes | 1 hallazgo low abierto |
| Mi página | #9 | feat/panel-mi-pagina | Construido en verde; falta limpieza, seguridad y QA |
| Finanzas | #10 | feat/panel-finanzas | Construido en verde; falta limpieza, seguridad y QA |

## Vuelta 1 (22/11/2026)

Construyó las nueve unidades del PRD v1.4. Pasaron todas las fases y se fusionaron #3, #5 y #6. Las demás quedaron bloqueadas por hallazgos de QA sin cerrar.

## Vuelta 2 (23/11/2026, madrugada)

Se cortó a medias por límite de uso. El responsable entregó `gato_asomandose.png` (#11) y fijó el método de fidelidad de `docs/DISENO.md`.

## Regla obligatoria de UI literal (23/11/2026, 03:30)

El responsable pidió seguir los wireframes al pie de la letra: solo las pantallas, ventanas emergentes y desplegables dibujados, con las medidas, rotaciones y recortes del SVG (tolerancia ±1 px). Quedó como cambio 7 en `docs/CAMBIOS_PRD_TRD.md`. Lo que salió de la interfaz: aviso de cookies y GA4, panel de filtros, índice `/colecciones`, `/dev/ui-kit`, menús móviles, avisos flotantes y esqueletos de carga.

Excepción del mismo día (07:55): la página 404 se mantiene para toda ruta desconocida.

## Vuelta 3 (23/11/2026, 07:00 a 14:20)

Se fusionaron #12, #4 y #13. La corrida se pausó a pedido del responsable y se reanudó sobre el trabajo sin commitear de cada rama.

Hallazgos que siguen abiertos tras dos rondas de corrección:

| PR | Severidad | Defecto |
|---|---|---|
| #7 | high | `ProductForm` permite guardar una prenda publicada sin fotos; el catálogo falla al renderizarla (`imageUrl(undefined)`). |
| #14 | medium | El enlace del carrito en la barra mide 41×38 px por debajo de 1024 px; el mínimo táctil es 44 px. |
| #8 | low | La respuesta del Chat IA que llega después de salir de la pantalla no se guarda en el historial. |

Portada (#2), Mi página (#9) y Finanzas (#10) terminaron la construcción en verde, pero el flujo no las pasó a limpieza: sus constructores dejaron notas en el campo de bloqueo y el flujo las tomó como bloqueos reales.

Pendientes de integración:

- `components/ui/Modal.jsx`: la rama de la tienda reduce opciones que usa Mi página (`hideClose`, `classNames`). Hay que integrarlas antes de fusionar la segunda.
- Al terminar todo: borrar `Toast.jsx`, `Skeleton.jsx` y `ToastProvider`, y la rama `develop`.
- Staging en Vercel: no existe proyecto; espera la sesión del responsable.

Higiene de git: se reescribieron los mensajes de commit de #7, #8 y #10 que citaban archivos de configuración del asistente. Los árboles no cambiaron.

## Vuelta 4

Pendiente: cerrar los tres hallazgos abiertos y pasar #2, #9 y #10 por limpieza, seguridad y QA.
