# Guía de diseño para construir pantallas

La interfaz sigue **al pie de la letra** los wireframes de alta fidelidad del equipo UI/UX
(Eleanor Saucedo, Laura Flores, Bruno Pedraza, Marifer Carballo). Los wireframes definen la
jerarquía, la composición, las medidas y los textos de interfaz; los recursos gráficos salen de la
carpeta `Assets/` del equipo, ya importados en `frontend/public/assets/` con
`scripts/assets/import-ui-assets.sh`. No se inventan estilos, colores ni ilustraciones nuevas.

Los wireframes están en el lienzo de **1440 px** (solo versión escritorio). La versión móvil se
construye con el mismo componente y los puntos de quiebre de Tailwind (`sm`, `md`, `lg`), sin
desplazamiento horizontal desde 360 px (RNF-03).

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

| Lugar | Recurso |
|---|---|
| Portada: gato sobre la foto | `/assets/mascot/logo-logosinfondo.webp` + logotipo en `font-display` |
| Franja de marcas inclinada | `site.marcas` (logos en `/assets/brands/`) |
| «Nuestras Colecciones» | `/assets/mascot/pose4.webp` (gato acostado) |
| Tarjeta Instagram / TikTok | `/assets/mascot/pose5.webp` / `/assets/mascot/pose14.webp` |
| Banner del catálogo (y fondo de la ficha) | foto `bloques.catalogo` + `/assets/mascot/gato-asomandose.webp` apoyado en el borde inferior del banner |
| Banner de colección | portada del estilo + `/assets/mascot/pose6.webp` (brazos arriba) |
| ¿Quiénes Somos? | `/assets/mascot/logo-logosinfondo.webp`; llamado final «Encuentra tu próximo favorito» con `/assets/mascot/gato-asomandose.webp` apoyado en el borde superior de la tarjeta |
| Pie | `/assets/mascot/logo2.webp` (cara blanca) |
| Inicio de sesión del panel | `/assets/mascot/logoprincipal.webp` en círculo blanco |
| Chat IA | `/assets/mascot/logo-logosinfondo.webp` como avatar de «VINTAGITO IA» |
| Error 404 | `/assets/mascot/error.webp` |
| Botón de cerrar de los modales | `/assets/mascot/pata.webp` con la geometría del SVG «Ventana emergente»: recorte de 130,934 × 117,051 girado 24,9954° y la cruz de dos trazos blancos de 9 px; sobresale 80,05 px arriba y 60,22 px a la derecha de la tarjeta (en móvil, a mitad de tamaño dentro de la esquina) |
| Favicon | `/favicon.ico` (16, 32 y 48 px), `/favicon.png` (512 px) y `/apple-touch-icon.png` (180 px, fondo blanco): la cara del gato recortada sin margen |
| Íconos | `<Icon name="…">` con los SVG de `/assets/icons/` (ver `NOTICE.md`) |

El gato asomado con las patas (`Assets/MASCOTA/gato_asomandose.png`) y la huella
(`Assets/MASCOTA/PATA.png`) los entregó el equipo UI el 23/11/2026; se importan con transparencia y la
huella se recorta al dibujo. Lo que todavía no viene en `Assets/` se toma del archivo de Figma de los
wireframes; si tampoco está ahí, se usa el recurso más cercano de la tabla y queda anotado como
pendiente para el equipo UI.

## Medidas clave (lienzo de 1440 px)

- **Barra superior**: negra, 118 px de alto; logotipo a 48 px del borde; buscador en píldora de 698×42 px
  centrado; carrito de 56 px a la derecha.
- **Menú**: blanco, 107 px de alto, borde inferior negro de 4 px, cuatro enlaces en `font-heading` de 35 px;
  el activo va subrayado de 3 px.
- **Tarjeta de prenda**: foto 261×285 con borde negro de 2 px; etiqueta negra de 119×27 sobre la foto,
  abajo a la izquierda; bloque inferior de 111 px con título (DM Sans 15 px), precio (`font-heading` 29 px)
  e ícono de carrito. Cuatro columnas en `x = 87, 424, 763, 1102`, filas cada 473 px.
- **Banner de catálogo**: foto a todo el ancho de 441 px de alto con borde de 4 px, título en `font-display`
  de 120 px y subtítulo en `font-heading`.
- **Ficha (modal)**: tarjeta blanca con borde de 2 px y radio de 48 px; foto 380×420 con tres miniaturas
  debajo; a la derecha nombre en `font-display` mayúsculas, talla, estado, largo, ancho, «Precio: Bs 230» y
  botón negro «Llevar al Carrito».
- **Carrito**: tarjeta de productos con radio de 32 px y separadores `line`; ticket gris `receipt` con
  bordes dentados arriba y abajo, sombra y botón «Confirmar Compra».
- **Panel**: barra superior negra de 88 px; menú lateral negro de 224 px con la opción activa en blanco;
  lienzo `canvas`; tarjetas blancas con radio de 8 px; tablas con cabecera `canvas` en mayúsculas de 11 px.

Los PNG renderizados de cada wireframe están en
`~/qa-workspace/reports/Utmostbrian__VintagitoZZZ/wireframes/` (fuera del repo, por su peso).

## Cómo se verifica la fidelidad con el wireframe

Cada pantalla se compara contra su PNG a 1440 px antes de abrir o actualizar su PR:

1. Captura de página completa con Playwright (navegador Brave en modo headless) a 1440 px de ancho,
   con el mock y las fotos de `vintagitozzz/dev`.
2. Superposición y diferencia contra el wireframe (`magick compare`) para ubicar desvíos de
   posición, tamaño y alineación. Las fotos y los textos de negocio pueden cambiar; la estructura no.
3. Tabla de medidas en el PR: para cada bloque (barra, menú, banner, títulos, tarjetas, botones,
   mascota) la caja del wireframe frente a `getBoundingClientRect()` de la pantalla construida. La
   tolerancia es de ±4 px en posición y tamaño; lo que la supere se corrige o se explica.
4. Captura a 360 px para comprobar que la versión móvil no tenga desplazamiento horizontal (RNF-03).
