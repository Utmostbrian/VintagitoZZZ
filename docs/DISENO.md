# Guía de diseño para construir pantallas

La interfaz sigue **al pie de la letra** los wireframes de alta fidelidad del equipo UI/UX
(Eleanor Saucedo, Laura Flores, Bruno Pedraza, Marifer Carballo). Los wireframes definen la
jerarquía, la composición, las medidas y los textos de interfaz; los recursos gráficos salen de la
carpeta `Assets/` del equipo, ya importados en `frontend/public/assets/` con
`scripts/assets/import-ui-assets.sh`. No se inventan estilos, colores ni ilustraciones nuevas.

Los wireframes de escritorio están en el lienzo de **1440 px** y los de «RESPONSIVO MÓVIL» en el de
**892 px**. Bajo lg, las páginas que tienen wireframe móvil se dibujan sobre ese lienzo (sección «Lienzo
móvil de 892 px»); las demás se reacomodan con el mismo componente y los puntos de quiebre de Tailwind
(`sm`, `md`, `lg`). Ninguna tiene desplazamiento horizontal desde 360 px (RNF-03).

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
- Ancho completo (pedido del responsable, 23/11/2026): no hay caja de 1440 px centrada. Títulos, botones
  y mascotas conservan su tamaño del SVG y llevan su centro a la misma fracción del ancho que en el
  wireframe: `wf-cx-N` (en `theme.css`) pone el centro en N/1440 del ancho; N va en múltiplos de 0,25 y la
  pieza necesita un `left` estático de 0. Los fondos a sangre y el buscador del menú usan `wf-x`/`wf-w`;
  las piezas anidadas conservan su distancia al padre y los grupos que se tapan se mueven juntos.
- Columnas fluidas (cambio 32, 24/11/2026): cada rejilla de tarjetas toma del SVG su número de columnas,
  sus márgenes izquierdo y derecho y su hueco en px de maquetación; las columnas (`grid-cols-4` o `Nfr`
  con los anchos del SVG) reparten el resto, así las tarjetas crecen con la ventana y no quedan franjas
  libres. Catálogo y colecciones toman su marco de `CARD_FRAME` (`pageContainer.js`).
- Ventanas: la ficha de prenda guarda los 184 y 177 px del SVG a cada lado y arriba los 104 px que dejan
  ver la huella; sus fotos conservan el alto del SVG. Las del panel se anclan con `WIREFRAME_DIALOG_FRAME`.
  Ninguna se centra en la pantalla; el aviso de cookies es una tarjeta suelta y va centrado abajo.
- Panel y pantallas de acceso (cambio 40, 24/11/2026): desde lg no usan 0,67. Su lienzo mide el ancho del
  SVG (1440 px) y la escala es el ancho de la ventana / 1440, con tope en una ventana de 2560 px
  (`--admin-panel-max-width`, escala 1,78). Las raíces de `AdminLayout` y `AuthLayout` llevan
  `data-admin-panel` y `theme.css` cambia `--design-scale` con `:root:has([data-admin-panel])`. Bloques,
  huecos, textos y alturas crecen con el mismo factor: cada pantalla es su wireframe ajustado al ancho de la
  ventana, sin huecos que crezcan. Medida esperada: SVG × ancho de la ventana / 1440, ±1 px. Más allá del
  tope la escala queda en 1,78 y el lienzo crece: las columnas fluidas reparten el ancho de más. En un
  navegador sin división de longitudes en `zoom` (Firefox) queda la regla anterior: 0,67 y columnas fluidas.
- Las media queries leen el ancho real de la ventana. Un corte de lienzo es su ancho × 0,67, con lg
  como piso: `xl` (lienzo de 1280 px) coincide con lg (64rem), porque en lg el lienzo ya mide 1528 px.
  No se usan cortes arbitrarios (`min-[…]:`) ni `2xl`, porque no compensan la escala.
- Medición: ventanas de 1440 × 900 y 1920 × 1080; la caja del SVG se lleva a la misma fracción del
  ancho (centro, borde o interior según la pieza) × 0,67, tolerancia ±1 px.
- Límite conocido: el navegador redondea el grosor de los bordes a píxeles enteros del lienzo escalado
  (con cualquier densidad de pantalla). Cada borde que se apila en vertical corre lo que sigue hacia
  arriba, y en las secciones bajas de la portada y de «Nosotros» la diferencia acumulada llega a unos
  1,5 px reales.

## Lienzo móvil de 892 px (cambio 43, 30/11/2026)

Bajo lg, cada página con wireframe móvil se dibuja sobre el lienzo de 892 px de su SVG, escalado al ancho
de la ventana. La portada, la barra, el pie, Acerca de Nosotros, Catálogo, Colección y la ficha de la
prenda lo usan; carrito, pedido y 404 siguen a escala 1.

- La raíz de la página lleva la utilidad `mobile-canvas` (`theme.css`): `zoom` = ancho de la ventana / 892
  (`--mobile-wireframe-width`). `html` no se escala bajo lg (lo vigila `designScale.test.js`).
- Las medidas del código son las del SVG móvil, en px del lienzo. En un componente que también se usa
  fuera del lienzo van con `max-lg:in-[.mobile-canvas]:`, así fuera de él conserva las de escritorio.
- Dentro del lienzo, `--design-scale` vale la escala del lienzo y `--viewport-height` es `100dvh / escala`.
  El alto de la ventana se sigue usando solo como `var(--viewport-height)`.
- Área táctil: un control que el wireframe dibuja más chico lleva `tap-area`, que agrega 44 px reales
  centrados sobre el dibujo sin mover su caja. Si dos controles se tocan, `--tap-width` acota el ancho para
  que no se pisen. En las tarjetas, el enlace del título se estira sobre el cuerpo
  (`after:absolute after:inset-0`) y los botones que van después en el DOM quedan encima.
- Foco en cajas recortadas: el `clip-path` de las tarjetas de colección corta el `outline`, así que el padre
  con foco usa `focus-stroke`, que dibuja con `drop-shadow` un trazo blanco y otro negro de 3 px reales
  siguiendo la forma, sin cambiar ninguna caja.
- Sin división de longitudes en `zoom` (Firefox y Safari anterior a 18.2), el lienzo baja al escalón de
  ancho más cercano (320, 360, 390, 430, 640 o 768 px) y se centra.
- Medición: Playwright a 320, 360, 390 y 430 px, en px del lienzo frente al SVG móvil, ±1 px.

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
  | Aviso de cookies | Alta Fidelidad / cookies |

- Adaptación universal: desde lg, a todo el ancho y al 67 % (el panel y el acceso, a ancho / 1440 por el
  cambio 40), cada pantalla conserva las medidas y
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

## Movimiento (pedido del responsable, 24/11/2026)

Los wireframes dibujan el estado en reposo; el movimiento solo suaviza el paso entre dos estados que ya
existen, para que nada aparezca ni desaparezca de golpe. El estado final de cada pantalla no cambia.

- **Un solo lugar para el tiempo y la curva.** `theme.css` fija `--default-transition-duration: 200ms`
  y `--default-transition-timing-function: var(--ease-out)`. Toda clase `transition-*` de Tailwind y la
  animación `animate-fade-in` los usan. Ningún componente fija su propia duración o curva (lo vigila
  `src/styles/motion.test.js`). La excepción es el carrusel de favoritas (`FeaturedGrid`), que tiene su
  tiempo medido propio (`FEATURED_TRANSITION_MS` y `FEATURED_EASING`); el giro de las vecinas bajo lg y
  el crecimiento de la central desde lg usan ese mismo tiempo, así la carta llega girada justo al llegar.
- **Solo opacidad y desplazamiento.** Nada anima el ancho, el alto ni la posición en el flujo: no hay
  saltos de maquetación (CLS) por el movimiento. El carrusel de categorías bajo lg mueve cada tarjeta con
  `translate` y `scale` desde la caja central, no con `left` ni `width`.
- **Carruseles bajo lg.** Ninguna tarjeta aparece ni desaparece de golpe: la que sale de la pantalla se
  desvanece quieta en la caja donde estaba y la que entra aparece con un fundido en la suya. En favoritas,
  las extremas esperan invisibles en la caja de la vecina de su lado (siguen fuera del orden de foco). En categorías,
  la que salta de un lado al otro (tramo lejano o loop de tres) no cruza la pantalla: entra desde opacidad 0 en su caja
  nueva, con la duración de su transición.
  La pausa del carrusel de favoritas, de la cascada de colecciones y de la franja de marcas es invisible y
  solo la causa un cursor encima (o el foco de teclado en favoritas y colecciones); un toque no las deja
  detenidas.
- **Cascada de «Nuestras Colecciones»** (pedido del 30/11/2026, «como el carrusel de Categorías»): en
  todos los anchos rota sola cada 2,5 s (`useAutoplay`); cada tarjeta pasa a la caja siguiente de la
  cascada con `transform` y el tiempo y la curva del tema, y la del frente vuelve al fondo con un fundido.
  La de más adelante queda encima, como en el SVG. Al tocar o activar con el teclado una tarjeta, pasa al
  frente y al terminar la transición abre su colección; la del frente la abre en el acto. Con movimiento
  reducido no rota ni anima y abre en el acto.
- **Equivalentes táctiles.** Lo que el escritorio muestra al pasar el cursor tiene su par bajo el dedo
  con `active:` (crecimiento de tarjetas, zoom de las fotos de estilos, fondo de botones, subrayado del
  pie) y no queda pegado: el `hover:` de Tailwind solo aplica con puntero que permite hover, y los que
  necesitan un puntero fino lo piden con `pointer-fine:`. La lista principal del menú móvil sube al
  abrirse como el desplegable de escritorio.
- **Enlaces y botones** suavizan el color, el fondo, el borde y la opacidad. El anillo de foco aparece al
  instante.
- **Ventanas y desplegables** (ficha de prenda, modales del panel, menú de perfil, colecciones del menú,
  desplegables de Inventario y de Mi página, aviso de navegación) entran y salen con un fundido común:
  el hook `usePresence` y la clase `PRESENCE_FADE_CLASS` de `src/hooks/usePresence.js`. Al cerrar, el
  elemento queda montado e inerte (sin clics ni foco) hasta que termina el fundido; el foco vuelve al
  disparador en el mismo momento del cierre. La caja de los modales sube 8 px al entrar y baja al salir.
  Las ventanas que el padre monta solo mientras están abiertas (`{item && <Ventana />}`) se envuelven en
  `<Presence when={item}>` (`src/components/ui/Presence.jsx`): al cerrar las deja montadas con su último
  contenido y, por `ExitingContext`, su `Modal` se desvanece como si recibiera `open={false}`. Reabrir
  durante la salida monta una ventana nueva, sin lo escrito antes.
- **Páginas y secciones del panel** entran con un fundido de opacidad (`[&>*]:animate-fade-in` en el
  `<main>`). No retrasa la interacción ni el foco (RNF-04): el contenido es operable desde el primer
  cuadro. La página pública se vuelve a montar al cambiar de ruta (`key` por `pathname` en el
  `PublicLayout`), así también hay fundido entre dos colecciones; abrir la ficha (`?prenda=`) no la
  vuelve a montar.
- **Fotos** aparecen con un fundido cuando terminan de cargar, sin cambiar su caja. La foto con
  `priority` (la del primer pantallazo) se pinta sin fundido para no retrasar el LCP (RNF-02).
- **Desplazamiento a un destino** (cambio 37): los enlaces de «Navegación» y «Nosotros» del pie y
  «Colecciones» del menú llevan con el desplazamiento suave del navegador (`behavior: 'smooth'`, sin
  duración propia) al inicio de la página o al borde superior de la sección, también en la misma página.
  Viniendo de otra página, la sección se sigue mientras carga lo de encima, hasta que la persona desplaza
  por su cuenta, y el foco pasa al destino sin desplazar. Las demás
  navegaciones, Atrás y Adelante no se animan; con `prefers-reduced-motion` el salto es instantáneo.
- **`prefers-reduced-motion: reduce`**: toda animación y transición dura 0,01 ms, así que no hay
  movimiento; los estados finales son los mismos.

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
| `/assets/collections/<estilo>.webp` | Foto del banner de cada «Colección …» (`collection-banners.py`, recorte del pattern; es la `portada` de la colección, cambio 38) |

Además:

- Los logos de `/assets/brands/` salen de `scripts/assets/brand-logos.py`: cada uno al doble de su caja
  del SVG Home, con el recorte de su pattern y el giro que se aparta del de la franja (−2,684°). La
  franja los dibuja a la mitad (`srcset … 2x`), separados 29 px (el promedio del SVG). Un logo subido
  desde Mi página, sin esa geometría, queda dentro de la caja común de 122×65 px.
- Las capturas de perfil de «¡Nuestras Redes!» (cambio 44) salen de «01 · Home — MÓVIL» con
  `scripts/assets/social-captures.py`, con el recorte de sus patterns y sin metadatos. No viven en
  `/assets/`: están en Cloudinary (`site/social-instagram-profile` y `site/social-tiktok-profile`) y llegan
  por `social_links.captura`.
- Las fotos de grupo de Acerca de Nosotros y las portadas de Chompas y Deportivos son las de sus
  wireframes, subidas a Cloudinary con public_id propio (`site/about-*`, `site/home-category-sweaters`,
  `site/home-collection-sports`) y sin EXIF ni GPS (#72).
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
- `/assets/mascot/gato-asomandose.webp` es el gato del aviso de cookies (240 × 240 en `x = 37, y = 0` del
  SVG «cookies»), que asoma 59 px sobre la tarjeta. También lo usan «Sobre nosotros» y el banner del catálogo.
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
| Desplegable «Colecciones» | Colección Old Money | caja de 223 × 248 en `x = 796, y = 224` con borde 4 sin borde superior; filas de 62 px; texto DM Sans 31; triángulo de 28,6 × 15,8 en `x = 992,2`, `y = 168,3` cerrado y `y = 163` abierto. Bajo lg la caja se centra en el menú y cuelga de su borde inferior. También en el inicio, con la misma caja y posición y sin subrayado (cambio 37) |
| Desplegable «Categorías» | CATÁLOGO (cerrado) y Colección Old Money (abierto) | caja cerrada de 300 × 40 en `x = 88, y = 874` con borde 2 y el triángulo de 28,58 × 15,75 a 14 px del borde derecho, que gira al abrir; abierta, la caja de «Colecciones» (borde 4 sin borde superior, filas de 62 px, DM Sans 31, fila activa en negro) colgada de su borde inferior y con su ancho (cambio 34) |
| Aviso de cookies | cookies | lienzo 1042 × 696 fijo al pie con su centro en la mitad del ancho (720/1440, regla de ancho completo); tarjeta blanca 1042 × 515 en `y = 181`, radio 31, sin borde ni sombra; capa `z-30`, debajo del desplegable «Colecciones» (`z-40`) y de la ficha (`z-50`) |
| Texto del aviso | cookies | título Moon Get 24 a 68 px del borde superior de la tarjeta; cuerpo DM Sans 30 (`opsz` 14), interlínea 39, en 905 px desde `x = 90` |
| Botones «Aceptar» y «Rechazar» | cookies | caja visible con el trazo de 2 px: 229 × 53 en `x = 208` y 228 × 53 en `x = 604`, `y = 588`, radio 22, Coolvetica 26 |
| Pantalla 404 | UPS, PARECE QUE LA PAGINA NO FUNCIONA | 1440 × 900 en blanco, sin barra ni pie; gato `error.webp` de 552 × 552 en `x = 30, y = 139` (centro 306/1440), sin recorte ni giro; textos desde `x = 586` en un bloque de 672 px (centro 922/1440). Desde lg se escala al ancho de la ventana (ancho / 1440, como el panel) en vez del 67 % |
| Textos de la 404 | UPS, PARECE QUE LA PAGINA NO FUNCIONA | «ERROR 404» Coolvetica 70, línea base 282; «¡Ups!» y «Parece que la página no funciona» Coolvetica 50, interlínea 60, líneas base 390 y 450; «Lamentamos el inconveniente, inténtelo de nuevo más tarde» DM Sans 300 a 24, línea base 507,55; todo `ink` (cambio 41) |
| Botón de la 404 | UPS, PARECE QUE LA PAGINA NO FUNCIONA | «Volver al inicio», enlace a `/` con `Button`: 234 × 60 en `x = 587, y = 578`, radio 20, fondo `ink`, texto `paper` en DM Sans Bold (700) a 30 centrado. Va en la columna de los textos, 1 px a la derecha de su borde y 66,6 px bajo «Lamentamos…» (cambio 41) |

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

### Panel (SUPER ADMIN)

Medidas del SVG a 1440 px. Desde lg el panel se dibuja sobre un lienzo de 1440 px escalado al ancho de la
ventana (cambio 40 de `CAMBIOS_PRD_TRD.md`; escala = ancho / 1440, tope en 2560 px), así que cada medida en
la ventana es SVG × ancho / 1440: a 1440 px, las del SVG; a 1470, × 1,02; a 1920, × 1,33. El reparto en
columnas fluidas que sigue abajo (cambio 31) da exactamente el SVG sobre ese lienzo y solo reparte ancho
de más por encima del tope o sin la regla (Firefox, que queda en 0,67).
El menú lateral (224 px) y la barra superior van pegados a su borde. Desde lg cada sección ocupa todo
el ancho a la derecha del menú (cambio 31 de `CAMBIOS_PRD_TRD.md`), con los márgenes laterales de su SVG: 59 y 54 px en Inicio, 36 y 28 px en Chat IA y 32 px en Mi página, Inventario, Finanzas y Redes
sociales. Dentro, el orden y las proporciones son los del SVG: las columnas se reparten en fracciones de
sus anchos dibujados (729/310 en Inicio, 319/833 en Chat IA, 744/376 en Finanzas, 378/338 en el
formulario de prenda, 420/401 en el modal de colección) y las tablas, las burbujas del chat, el resumen
de Inventario y la vista en vivo de Redes sociales llevan sus anchos y posiciones como fracción del ancho
interior del wireframe (1104, 1112, 760, 1152 y 1099 px). Las tarjetas de destacados, colecciones y
marcas de Mi página llenan seis columnas con los 26 px del SVG entre sí y la proporción de cada tarjeta.

Cada modal del panel se ancla a los bordes izquierdo, derecho y superior de su rect en el SVG de 1440 px
y se escala con el panel; no se centra. Las medidas, en px del SVG (izquierda, derecha, arriba,
alto): «01 · Inicio _ Añadir producto» 387, 204, 434, 780; «Añadir/editar producto» 394, 197, 209,
780; «Añadir colección» 358, 159, 357, 406; «Eliminar producto» 586, 363, 447, 247; la colección de
Mi página 367, 150, 335, 406; los productos destacados 312, 113, 306, 441, y «Ventana guardar» 581,
368, 382, 247. El alto es el del SVG: las fotos del formulario de prenda y del modal de colección
conservan su alto dibujado (491 y 155 px) cuando la ventana se ensancha. Si la ventana es más baja que
el dibujo, el modal sube hasta que entra completo con 24 px de aire. Por debajo de lg siguen como antes.

Medición del cambio 31, con la escala 0,67 que el cambio 40 reemplazó en el panel (Chromium, alto 900; anchos
390, 1024, 1280, 1440, 1470 y 1920): sin scroll horizontal en
ninguno; desde lg el contenido va del borde del menú (150 px) al borde de la ventana, los márgenes de cada
sección son los del SVG × 0,67 y los bordes izquierdo, derecho y superior y el alto de los seis modales
medidos quedan a 0,1 px o menos del SVG × 0,67 en todos los anchos de 1024 a 1920 (la ventana de salir
sin guardar queda cubierta por su test unitario). Quedan fuera, sin inventar layout: las fotos de las
tarjetas de colección de «02 · Mi página _ Inicio», que el SVG dibuja más anchas que su tarjeta y
pisándose entre sí, mientras que la pantalla recorta cada foto a su tarjeta; el ancho de las cifras y
textos de los indicadores, la dona y el gráfico, que dependen de los datos; y la vista previa en vivo, que
ocupa todo el ancho interior (cambio 23 de `CAMBIOS_PRD_TRD.md`).

Medición del cambio 40 (Chromium y WebKit, alto 900; panel a 1280, 1440, 1470, 1920 y 2560, acceso a 390,
1280, 1440, 1470 y 1920): sangrías, anchos de columna, huecos y separaciones entre bloques de las seis
secciones, y tarjeta, panel blanco, campos, botones y fila de huellas de las cuatro pantallas de acceso,
quedan a ±1 px de SVG × ancho / 1440 a 1440 px. En otros anchos se pasan solo las alturas que dependen del
texto (tarjeta de redes, hasta 1,8 px a 2560; campo del chat, 1,6 a 2560) y el píxel que ya sobraba a 1440 en la tarjeta de acceso
(1,3 px a 1920). Sin scroll horizontal en ningún ancho. A 390 px nada cambia. Tablas y capturas en
`~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/dimensiones-panel/`.

| Elemento | Wireframe | Valor del SVG |
|---|---|---|
| Barra superior y menú lateral | todas las del panel | negro, barra de 1216 × 88 desde `x = 224`, menú de 224 px de ancho |
| Ítem activo del menú | todas las del panel | 229 × 42 en `x = -1`, fondo `#f7f7fa`, borde blanco de 2; etiqueta en `x = 58` |
| «Cerrar sesión» | todas las del panel | texto en `x = 58,6` (Coolvetica, mayúsculas), 46,7 px sobre el borde inferior de la ventana (`lg:pb-[30px]`), como en «05 · Finanzas» y «02 · Mi página» |
| Tarjeta de acceso | 0 · Inicio de sesión | 502 × 653 en `x = 471, y = 70`, radio 30; campos de 415 × 47 radio 10; botón 215 × 46 radio 9 con borde blanco de 2 |
| Cabecera «Vista en vivo» | 01 · Inicio y 06 · Redes sociales | 1103 × 64 en `x = 283`, fondo `#f7f7fa`, borde negro de 2; íconos de 17,5 px en `#777482` |
| Recuadro de la vista en vivo | 01 · Inicio | 1103 × 560 con borde de 2 y radio 16; la tienda ocupa el ancho interior |
| Barra de desplazamiento de la vista en vivo | 01 · Inicio | franja de 18 de ancho a la derecha de la tienda, fondo `#f7f7fa`, sin carril; flechas de 8,66 × 7,5 en `#777482`, la de arriba a 4 del borde superior y la de abajo a 6 del borde inferior; pulgar de 10 de ancho en `#777482` con 4 libres a cada lado, que recorre desde 16 bajo el borde superior hasta 4,5 sobre la flecha de abajo. La dibuja el panel (`PreviewScrollbar`) y la tienda oculta la suya solo dentro del iframe (cambio 36) |
| Selector de período | 01 · Inicio | 115 × 39, radio 5,5, borde `#e5e3eb`, sin flecha; texto de 12 px a 13 px del borde interior, entra completo «Últimos 90 días» |
| Franja de indicadores | 01 · Inicio | tres columnas de 341, 352 y 335 px separadas por líneas negras de 1 px |
| Gráfico de ventas | 01 · Inicio | 728 × 244; huella de 32 px girada 25° en cada semana; subtítulo de 12 px «Ventas semanales durante … · En bolivianos (Bs)» en `x = 307` |
| Dona de inventario | 01 · Inicio | caja de 200 px; anillo negro de radio 75 y trazo 25, anillo `#b8b8b8` de radio 78 y trazo 18,5; porcentajes en píldoras de 47 × 24 en `(1296, 1199)` y `(1131, 1218)` |
| Dona de inventario | 04 · Inventario | caja de 282 px; anillo negro de radio 122,2 y trazo 37,6, anillo `#7d7d7d` de radio 126,3 y trazo 28,3; píldoras de 78 × 40 |
| Dona de gastos | 05 · Finanzas | caja de 256 px; anillos de radio 111,4, 111 y 113,4 con trazos de 32, 25,5 y 18 |
| Accesos rápidos | 01 · Inicio | cuatro botones de 243 × 71 al eje del borde (245 × 73 por fuera), radio 19, borde 2, en `x = 284, 571, 858, 1142`, `y = 1512`; cuatro columnas desde lg (1024 px de ventana; `xl` coincide con lg) dentro de la columna de 1103 px, así que miden lo mismo con cualquier ancho; 16 px de margen interior a la derecha |

Las tres donas del panel comparten un solo diseño, el de «05 · Finanzas» (pedido del responsable, 24/11/2026):
`features/admin/Donut.jsx`. Los tramos arrancan a las 12 y avanzan en sentido horario; cada tramo va en su
propio anillo (radio, trazo y color de su posición), con remate redondo, y el primero se dibuja encima. Un
tramo en cero no dibuja arco ni píldora y sigue en la leyenda. El centro es un párrafo con la etiqueta y la
cifra; la leyenda lleva el cuadro de color, el nombre y las cifras de cada tramo, y el porcentaje se redondea
a entero. Cada pantalla pasa sus medidas del SVG. Los radios y trazos son la media de cada arco medida desde
el centro del anillo negro: los arcos del wireframe no tienen grosor constante (el negro de Finanzas va de 31,25
a 36,75) y el gris de Finanzas tiene su centro 4 px más arriba que el negro.

En 01 · Inicio, los accesos rápidos se separan 42, 42 y 39 px, el texto del indicador central está 9 px a
la izquierda del centro de su columna y la leyenda de la dona tiene un paso de 27 px en los textos y de
29 px en los cuadros. El panel usa separaciones iguales y textos centrados; la diferencia máxima es 2 px.

Los PNG renderizados de cada wireframe están en
`~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/wireframes/` (fuera del repo, por su peso).

### Fidelidad estricta del panel (23/11/2026)

Medición a 1440 px contra el SVG, Δ = panel − wireframe:

| Elemento | Antes | Después |
|---|---|---|
| Leyenda del resumen de inventario | Δy −3 / −9 | ≤ 1 |
| Filas de la tabla de Finanzas | ±2–3 | ≤ 1 |
| Radios de Mi página (marcas, tarjetas) | 8 px frente a 5,5–6 | 6 px |
| Filas y «Mostrando» del selector de productos | +2 | ≤ 1 |
| Modal «Elegir colección» (título, grilla, lista) | +1 a +3 | ≤ 1 |
| «¿Eliminar producto?»: título | 38 px (306 × 35) | 36 px (293 × 33, igual al SVG) |
| «¿Eliminar producto?»: texto de los botones | Δy +1,7 | 0 |
| Vista en vivo de Redes sociales (títulos, mascotas, tarjetas y sus textos) | Δy −2,5 (tarjetas), −1,8 («Ven y siguenos en») | −0,5 (tarjetas), entre −0,8 y +0,5 en el resto |
| Íconos «Actualizar» y «Abrir» de la cabecera «Vista en vivo» (Inicio y Redes) | Δy −1,1 en el centro, −1,3 en el borde superior | Δy −0,1 en el centro, −0,3 en el borde superior |
| Modal «Añadir producto» abierto desde Inicio | Δy +38 | sin cambio: inconsistencia del wireframe |
| Subtítulo «Imagen de tarjeta (página principal)» del modal de colección | 24 px semibold: borde derecho +25, Δy +1 | 22 px bold con `opsz` 14: borde derecho −1, Δy 0 |
| Etiqueta «Nombre de visualización» del modal de colección | 23 px: Δx +2, borde derecho +8 | 22,5 px: Δx 0, borde derecho 0, Δy +1 |
| «Subir imágenes» del modal «Añadir producto» | Δy −2 (borde inferior) | Δy 0 (borde inferior), +1 (borde superior) |

Diferencias del propio wireframe (se listan, no se copian): el inventario de fondo de «Eliminar
producto» está 9 px más arriba que en «04 · Inventario»; en ese diálogo el título está 4 px a la derecha
del centro y los textos de los botones se desplazan −2,5 y +2 px en sentidos opuestos; en las pantallas
de Mi página, «Rotación automática» (+9), los títulos de tarjeta (+5 a +7) y las marcas (y 316 frente a
321 en Inicio) no coinciden entre sí; la lista «Elegir colección» tiene paso 35/35/33; el botón de
«Ventana guardar» mide 124 en vez de 135; la leyenda de la dona alterna pasos de 28 y 30 px; en
«04 · Inventario» la cifra de «Agotados» está 3 px a la izquierda del centro de su etiqueta, mientras que
las de «Total productos» y «Disponibles» van centradas (el panel centra las tres). «Cerrar sesión» no está a la misma distancia del borde inferior del lienzo en todos los
wireframes: 48,7 px en «06 · Redes sociales», 46,7 en «05 · Finanzas» y «02 · Mi página», 45,7 en
«04 · Inventario» y 40,7 en «01 · Inicio»; en x está en 58,6 salvo en «02 · Mi página» (64,2) y
«01 · Inicio» (63,2). Ningún margen único deja las cinco pantallas dentro de ±1 px: el panel usa 46,7
(la distancia de la mayoría) y 58,6, así que a 1440 px queda Δy +2 en Redes, −1 en Inventario y −6 en
Inicio.
«01 · Inicio _ Añadir producto» dibuja el modal en `y = 434` (borde exterior) sobre un lienzo de 1644 px,
centrado en el lienzo entero; «04 · Inventario_ Añadir_editar_producto» dibuja el mismo modal en
`y = 208` sobre 1120 px, centrado bajo la barra superior. El modal es fijo y se centra en la ventana,
así que no depende de la página que lo abre ni del scroll: a 1440 × 900 queda en `y = 104` desde
Inicio, con la página en 0 o desplazada 226 px, y en `y = 102` desde Inventario. Los +38 px solo
aparecen al medir con una ventana de 1644 px de alto: el wireframe de Inicio dibuja el modal 226 px más
abajo que el de Inventario, como si la ventana estuviera desplazada, así que el código no se cambia. El campo de imagen está duplicado en `inventory/ImageUploadField.jsx` y
`site-editor/ImageUploadField.jsx`; unificarlos queda fuera de esta corrección de medidas.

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
