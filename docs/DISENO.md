# Guía de diseño para construir pantallas

La interfaz sigue **al pie de la letra** los wireframes de alta fidelidad del equipo UI/UX
(Eleanor Saucedo, Laura Flores, Bruno Pedraza, Marifer Carballo). Los wireframes definen la
jerarquía, la composición, las medidas y los textos de interfaz; los recursos gráficos salen de la
carpeta `Assets/` del equipo, ya importados en `frontend/public/assets/` con
`scripts/assets/import-ui-assets.sh`. No se inventan estilos, colores ni ilustraciones nuevas.

Los wireframes están en el lienzo de **1440 px** (solo versión escritorio). La versión móvil se
construye con el mismo componente y los puntos de quiebre de Tailwind (`sm`, `md`, `lg`), sin
desplazamiento horizontal desde 360 px (RNF-03).

## Escala 0,67 desde lg (pedido del responsable, 23/11/2026)

23/11/2026: escala 0,67 (equivalente al zoom de 67 % del navegador) pedida por el responsable; reemplaza la
0,85 del mismo día.

Desde lg (1024 px de ancho) la página se dibuja al 67 % del wireframe: `html` lleva
`zoom: var(--design-scale)` y `--design-scale` vale 0,67 desde lg y 1 debajo (`theme.css`).

- Decisión: debajo de lg la escala queda en 1, por los objetivos táctiles de 44 px.
- Las medidas del código siguen siendo las del SVG; la escala se aplica una sola vez sobre `html`.
- El alto de la ventana se usa siempre como `var(--viewport-height)` y nunca con `dvh` o `vh`
  directos: `100dvh` también queda al 67 % y `--viewport-height` (`100dvh` / escala) lo compensa.
- El lienzo mide el ancho real / 0,67 (1528 px en una ventana de 1024, 2149 en una de 1440, 2194 en
  una de 1470).
- Ancho completo (pedido del responsable, 23/11/2026): no hay caja de 1440 px centrada. Cada pieza
  conserva su tamaño del SVG y lleva su centro a la misma fracción del ancho que en el wireframe:
  `wf-cx-N` (en `theme.css`) pone el centro en N/1440 del ancho; N va en múltiplos de 0,25 y la pieza
  necesita un `left` estático de 0. Los fondos a sangre usan `wf-x`/`wf-w`; las piezas anidadas
  conservan su distancia al padre y los grupos que se tapan se mueven juntos.
- Filas de tarjetas fijas: un contenedor `wf-cx` de ancho `calc(separación/1440 × 100% + ancho de
  tarjeta)` con `justify-between`, así el hueco crece con la ventana.
- Grilla de prendas de CATÁLOGO y de las colecciones (`CARD_FRAME` en `pageContainer.js`): marco con
  centro en 724,25 que va del centro 217,5 al 1232,5. Tarjetas de 263 × 287 (CATÁLOGO) y 259 × 287
  (colecciones): el SVG dibuja el rect con un trazo de 2 px centrado y el borde de CSS va por dentro.
- Las media queries leen el ancho real de la ventana. Un corte de lienzo es su ancho × 0,67, con lg
  como piso: `xl` (lienzo de 1280 px) coincide con lg (64rem), porque en lg el lienzo ya mide 1528 px.
  No se usan cortes arbitrarios (`min-[…]:`) ni `2xl`, porque no compensan la escala.
- Medición: ventanas de 1440 × 900 y 1920 × 1080; la caja del SVG se lleva a la misma fracción del
  ancho (centro, borde o interior según la pieza) × 0,67, tolerancia ±1 px.
- Límite conocido: el navegador redondea el grosor de los bordes a píxeles enteros del lienzo escalado
  (con cualquier densidad de pantalla). Cada borde que se apila en vertical corre lo que sigue hacia
  arriba, y en las secciones bajas de la portada y de «Nosotros» la diferencia acumulada llega a unos
  1,5 px reales.

## Regla obligatoria (decisión del responsable, 23/11/2026)

- Solo existen las pantallas, ventanas emergentes y desplegables que están en los wireframes. No se
  agregan pantallas, avisos, paneles, menús ni estados visuales que no estén dibujados.
- No queda código, ruta, componente ni recurso que la interfaz no use.
- Medidas, posición, rotación, recorte y tamaño de cada elemento y de cada recurso son los del SVG
  del wireframe, sin redondear ni estimar sobre el PNG.
- Lo que no viene suelto en `Assets/` se toma de lo que trae incrustado el propio wireframe
  (`scripts/assets/extract-wireframe-images.py`) o del archivo de Figma; no se reemplaza por un
  recurso parecido.
- Lo que el PRD o el TRD piden y los wireframes no dibujan queda fuera y se anota como desvío en
  `docs/CAMBIOS_PRD_TRD.md`.
- Solo se usan las ventanas emergentes entregadas en los wireframes:

  | Ventana | Wireframe |
  |---|---|
  | Ficha de la prenda | Alta Fidelidad / Ventana emergente |
  | Menú del perfil | 01 · Inicio _ soyadmin |
  | Añadir producto desde el inicio | 01 · Inicio _ Añadir producto |
  | Elegir colección de portada | 02 · Mi página _ Elegir colección |
  | Confirmar guardado | 02 · Mi página _ Ventana guardar |
  | Añadir o editar producto | 04 · Inventario_ Añadir_editar_producto |
  | Elegir colección de la prenda | 04 · Inventario _ Elegir colección de la prenda |
  | Añadir colección | 04 · Inventario _ Añadir colección |
  | Eliminar producto | 04 · Inventario _ Eliminar producto |

- Adaptación universal: desde lg, a todo el ancho y al 67 %, cada pantalla conserva las medidas y
  las posiciones relativas de su wireframe; en cualquier otro ancho,
  del celular de 360 px a monitores grandes, se reacomodan las mismas piezas con los mismos colores,
  tipografías, bordes, radios y recursos, sin agregar piezas ni cambiar el estilo.

## Tokens (`frontend/src/styles/theme.css`)

| Token | Valor | Uso en los wireframes |
|---|---|---|
| `ink` | `#000000` | Barra superior, pie, botones, bordes, etiqueta «Disponible» |
| `paper` | `#ffffff` | Fondo público, menú, tarjetas |
| `canvas` | `#f7f7fa` | Fondo del panel y cabeceras de tabla |
| `receipt` | `#e4e4e4` | Ticket «Resumen del pedido» del carrito |
| `field` | `#e5e3eb` | Campos deshabilitados, bordes suaves del panel |
| `line` | `#737373` | Separadores del carrito |
| `muted` | `#777482` | Textos secundarios del panel |
| `strong` | `#292735` | Texto principal del panel |
| `overlay` | negro al 25 % | Fondo detrás de los modales |

| Fuente | Clase | Dónde |
|---|---|---|
| Moon Get Heavy | `font-display` | Logotipo VINTAGITOZZZ, «Catálogo», «Colección …», «MI CARRITO», «¿Quiénes Somos?», nombre de la prenda en la ficha |
| Coolvetica | `font-heading` | Menú, títulos de sección, botones, precios, etiqueta «Disponible», títulos del panel |
| DM Sans | `font-sans` | Texto corrido, títulos de prenda en tarjetas, formularios, tablas |

> Coolvetica y Moon Get se usan con autorización para este proyecto universitario (no comercial).
> Un uso comercial exigiría la licencia de webfont de Typodermic para Coolvetica.

## Recursos por pantalla

[`docs/wireframes/imagenes-por-pantalla.md`](wireframes/imagenes-por-pantalla.md) lista cada imagen de
cada wireframe con su origen (archivo de `Assets/` o imagen extraída del wireframe), tamaño original,
caja, rotación y recorte. Se regenera con:

```sh
python3 scripts/wireframes/strip-svg.py "$ASSETS_DIR" <salida>
python3 scripts/wireframes/image-placements.py <salida> docs/wireframes/imagenes-por-pantalla.md
```

Imágenes que solo venían incrustadas en los wireframes y se importan con
`scripts/assets/import-ui-assets.sh`:

| Recurso | Dónde aparece |
|---|---|
| `/assets/mascot/huellas.webp` | Fila de huellas de las cuatro pantallas de inicio de sesión |
| `/assets/mascot/gato-acostado.webp` | «Nuestras Colecciones» de la portada |
| `/assets/mascot/gato-brazos-arriba.webp` | Banner de cada colección |
| `/assets/social/instagram.webp`, `/assets/social/tiktok.webp` | Pie de todas las pantallas públicas |
| `/assets/icons/basura.webp` | Quitar prenda en el carrito |
| `/assets/brands/dickies.webp` | Franja de marcas de la portada (versión del wireframe) |

Además:

- Los logos de `/assets/brands/` salen de `scripts/assets/brand-logos.py`: cada uno al doble de su caja
  del SVG Home, con el recorte de su pattern y el giro que se aparta del de la franja (−2,684°). La
  franja los dibuja a la mitad (`srcset … 2x`), separados 29 px (el promedio del SVG). Un logo subido
  desde Mi página, sin esa geometría, queda dentro de la caja común de 122×65 px.
- Las imágenes rasterizadas de `/assets/mascot/`, `/assets/icons/` y `/assets/social/` se importan con
  un lado mayor de hasta 1200 px, el doble del gato más grande que dibuja un wireframe (576 px en la
  portada). Dos quedan bajo el doble por su original: `gato-brazos-arriba.webp` (1081 px para 765
  dibujados) y `gato-acostado.webp` (500 px incrustados en el wireframe para 516 dibujados).
- `/assets/mascot/pata.webp` es el botón de cerrar de las ventanas emergentes y aparece en seis
  pantallas del panel.
- `/assets/mascot/fokin-x.svg` (`Assets/MASCOTA/fokin_x.svg`) es la X a mano sobre esa pata. Los cinco
  wireframes que la dibujan (Ventana emergente, Inicio _ Añadir producto, Inventario _ Añadir colección,
  Inventario _ Elegir colección de la prenda e Inventario_ Añadir_editar_producto) la traen como dos
  trazos blancos de 9 px que coinciden con el archivo (IoU 0,996) en una caja de 52,88 × 52,88 sin giro;
  en el SVG de la Ventana emergente, en `x = 1204,55, y = 908,61`. Se pinta en blanco con un `<filter>`
  SVG de `feColorMatrix` propio de cada huella, no con `invert` de CSS, que Safari e iOS ignoran en un
  `<image>` dentro de un SVG.
- El favicon es la cara del gato recortada sin margen: `/favicon.ico` (16, 32 y 48 px),
  `/favicon.png` (512 px) y `/apple-touch-icon.png` (180 px, fondo blanco).
- Los íconos de interfaz que no están en `Assets/ICONOS` (buscador, carrito, flechas) se copian
  como trazo desde el SVG del wireframe.

## Medidas

Cada pantalla se mide en su propio SVG; no se suponen medidas comunes entre pantallas. Ejemplo: la
tarjeta de prenda se dibuja con 261 × 111 px de bloque inferior en `x = 87, 424, 763` en «CATÁLOGO» y 257 × 111 px
en `x = 89, 426, 765` en las cuatro «Colección …». Algunos valores verificados:

| Elemento | Wireframe | Valor del SVG |
|---|---|---|
| Barra superior | todas las públicas | `rect` negro de 1440 × 114 |
| Logotipo de la barra | siete de las nueve públicas (no Colección Old Money ni Colección Streetwear) | `x = 49` |
| Buscador | siete de las nueve públicas (no Colección Old Money ni Colección Streetwear) | 699 × 42 en `x = 483, y = 40`, radio 21 |
| Tarjeta de la ficha | Ventana emergente | 1076 × 989 en `x = 185,5, y = 916,551`, radio 52,5, borde 3 |
| Chips de colección | Ventana emergente | 163 × 38, radio 19, borde 2, separados 193 px |
| Botón «Llevar al Carrito» | Ventana emergente | 336 × 77, radio 12, negro |
| Fondo de la ventana emergente | Ventana emergente | negro al 25 % sobre toda la página |
| Tarjeta «Producto» | CARRITO | 727 × 1068 en `x = 64, y = 454`, radio 45, borde 3; separadores `#737373` de 3 px y 636 de largo |
| Fila de prenda | CARRITO | foto 195 × 193 con borde 2, 38,5 px bajo el separador y 47,5 px sobre el siguiente; ícono `basura.webp` de 29 × 35 |
| Ticket «Resumen del pedido» | CARRITO | 537 × 1051,79 en `x = 832, y = 462,53`, dientes de 46,07 px, `#e4e4e4`, sombra 10/4 con desviación 8 al 25 % |
| Botón «Confirmar Compra» | CARRITO | 429 × 79,33 en `x = 890, y = 1025,53`, píldora negra, texto Coolvetica 40 |
| Recomendadas | CARRITO | cuatro tarjetas de 259 px de ancho en `x = 90, 427, 766, 1105`, separadas 78, 80 y 80 px |
| Desplegable «Colecciones» | Colección Old Money | caja de 223 × 248 en `x = 796, y = 224` con borde 4 sin borde superior; filas de 62 px; texto DM Sans 31; triángulo de 28,6 × 15,8 en `x = 992,2`, `y = 168,3` cerrado y `y = 163` abierto. Bajo lg la caja se centra en el menú y cuelga de su borde inferior |

Colección Old Money y Colección Streetwear dibujan la barra de otra forma: el logotipo en `x = 39,3` y el
buscador de 703,9 px en `x = 476,4`. La barra es una sola pieza compartida y sigue a las otras siete
pantallas, así que en esas dos el logotipo queda 9,6 px a la derecha de su wireframe a 1440 (12,8 a 1920)
y el buscador se corre 5,8 px y mide 3,3 px menos (7,2 px a 1920).

Desde lg, en CARRITO la tarjeta «Producto» (centro 427,5), el ticket (centro 1100,5), «MI CARRITO»
(centro 251), su subtítulo (centro 306,25) y el título de las recomendadas (centro 306,75) conservan su
ancho y van cada uno a su fracción del ancho; el botón «Confirmar Compra» conserva su distancia al ticket.
La fila de recomendadas es una fila de tarjetas fijas (centro 727, de 219,5 a 1234,5) con huecos iguales:
como el SVG las separa 78, 80 y 80 px, la segunda tarjeta queda 1,3 px a la derecha a 1440 (1,8 a 1920).

En CARRITO, las filas 2 y 3 no repiten las medidas de la fila 1 (la foto de la fila 2 baja 6 px y se corre
8 px a la derecha, el separador de la fila 3 está 8 px a la derecha). La lista usa las medidas de la fila 1
para todas las prendas, así que desde la fila 2 hacia abajo la página queda 3 a 7 px más arriba que el
wireframe; cada bloque conserva su distancia al bloque anterior.

El texto en DM Sans de los wireframes usa el tamaño óptico 14 (la fuente estática de Figma). La
variable lo ajusta solo al tamaño de letra y a 24 px queda 2,3 px más angosta, por eso el subtítulo del
carrito fija `font-variation-settings: 'opsz' 14`.

Los PNG renderizados de cada wireframe están en
`~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/wireframes/` (fuera del repo, por su peso).

## Cómo se verifica la fidelidad con el wireframe

Cada pantalla se compara contra su wireframe antes de abrir o actualizar su PR:

1. Las medidas, posiciones, rotaciones y recortes se leen del SVG de la pantalla (copia sin imágenes
   con `scripts/wireframes/strip-svg.py`), no se estiman sobre el PNG.
2. Captura de página completa con Playwright (navegador Brave en modo headless) en una ventana de
   1440 × 900 y 1920 × 1080 (ancho completo, escala 0,67), con el mock y las fotos de `vintagitozzz/dev`.
3. Superposición y diferencia contra el wireframe (`magick compare`) para ubicar desvíos de
   posición, tamaño y alineación. Las fotos y los textos de negocio pueden cambiar; la estructura no.
4. Tabla de medidas en el PR: para cada bloque (barra, menú, banner, títulos, tarjetas, botones,
   mascota) la caja del SVG llevada a la misma fracción del ancho × 0,67, frente a
   `getBoundingClientRect()` de la pantalla construida en esas dos ventanas. Solo se admite el redondeo a píxel del navegador (±1 px); cualquier otra
   diferencia se corrige.
5. Captura a 360 px para comprobar que la versión móvil no tenga desplazamiento horizontal (RNF-03).
