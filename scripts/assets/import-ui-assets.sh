#!/usr/bin/env bash
# Importa los recursos que entrega el equipo UI/UX (carpeta Assets/) al frontend.
#
# Por qué existe: la carpeta de diseño trae nombres con espacios y tildes, JPG con
# fondo blanco y fuentes en ZIP. El frontend necesita nombres ASCII estables,
# WebP con transparencia y fuentes WOFF2. Este script hace esa conversión de forma
# repetible, así cualquier compañero regenera los recursos con un solo comando.
#
# Uso:
#   ASSETS_DIR="/ruta/a/VintagitoZZZ/Assets" FONT_PYTHON=/ruta/python scripts/assets/import-ui-assets.sh
#
# Requisitos: ImageMagick 7 (magick), unzip y un Python con fonttools y brotli
# (pip install fonttools brotli). FONT_PYTHON apunta a ese intérprete.
set -euo pipefail

: "${ASSETS_DIR:?Definir ASSETS_DIR con la ruta de la carpeta Assets del equipo UI}"
FONT_PYTHON="${FONT_PYTHON:-python3}"
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PUBLIC_DIR="$REPO_ROOT/frontend/public"
ICONS_OUT="$PUBLIC_DIR/assets/icons"
MASCOT_OUT="$PUBLIC_DIR/assets/mascot"
BRANDS_OUT="$PUBLIC_DIR/assets/brands"
FONTS_OUT="$PUBLIC_DIR/fonts"
# Coolvetica y Moon Get: fuentes de display del diseño, uso autorizado solo para este proyecto universitario.
LICENSED_FONTS_OUT="$PUBLIC_DIR/fonts/licensed"

# Los logos de marca vienen numerados por mesa de trabajo; este es su orden en el archivo .af.
# Dickies sale del wireframe Home, que usa otra versión que la de Mesa de trabajo13.
BRAND_SLUGS=(carhartt nike polo-ralph-lauren adidas puma the-north-face zara marlboro tommy-hilfiger columbia nfl starter)

mkdir -p "$ICONS_OUT" "$MASCOT_OUT" "$BRANDS_OUT" "$FONTS_OUT" "$LICENSED_FONTS_OUT"

to_kebab_ascii() {
  echo "$1" | iconv -f UTF-8 -t ASCII//TRANSLIT | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-|-$//g'
}

import_icons() {
  for icon in "$ASSETS_DIR"/ICONOS/*.svg; do
    [[ "$(basename "$icon")" == ._* ]] && continue
    cp "$icon" "$ICONS_OUT/$(to_kebab_ascii "$(basename "$icon" .svg)").svg"
  done
}

# Las poses vienen en JPG con fondo blanco; se vuelve transparente solo el fondo
# conectado a las esquinas para no borrar el relleno blanco del gato.
import_mascot() {
  for image in "$ASSETS_DIR"/MASCOTA/*.{png,jpg}; do
    [[ "$(basename "$image")" == ._* ]] && continue
    local name
    name="$(to_kebab_ascii "$(basename "${image%.*}" | sed 's/^img_//')")"
    if [[ "$image" == *.jpg ]]; then
      magick "$image" -alpha set -fuzz 8% -fill none \
        -draw "color 0,0 floodfill" -draw "color %[fx:w-1],0 floodfill" \
        -draw "color 0,%[fx:h-1] floodfill" -draw "color %[fx:w-1],%[fx:h-1] floodfill" \
        -resize 800x800 -quality 90 "$MASCOT_OUT/$name.webp"
    else
      magick "$image" -resize 800x800 -quality 90 "$MASCOT_OUT/$name.webp"
    fi
  done
}

# Sin margen para que la cara del gato llene la pestaña en 16 y 32 px.
import_favicon() {
  local square="$PUBLIC_DIR/.favicon-square.png"
  magick "$ASSETS_DIR/MASCOTA/img_logo_LOGOsinfondo.png" -trim +repage \
    -background none -gravity center -extent "%[fx:max(w,h)]x%[fx:max(w,h)]" "$square"
  magick "$square" -define icon:auto-resize=48,32,16 "$PUBLIC_DIR/favicon.ico"
  magick "$square" -resize 512x512 "$PUBLIC_DIR/favicon.png"
  # iOS pinta de negro la transparencia y el contorno negro del gato se perdería.
  magick "$square" -resize 180x180 -background white -flatten "$PUBLIC_DIR/apple-touch-icon.png"
  rm -f "$square"
}

# Huellas, gatos, íconos sociales y el logo de Dickies solo vienen incrustados en los SVG de los wireframes.
import_wireframe_images() {
  local workdir
  workdir="$(mktemp -d)"
  trap 'rm -rf "$workdir"' RETURN
  python3 "$REPO_ROOT/scripts/assets/extract-wireframe-images.py" "$ASSETS_DIR" "$workdir"
  (cd "$workdir" && find assets -name '*.png') | while read -r image; do
    local target="$PUBLIC_DIR/${image%.png}.webp"
    mkdir -p "$(dirname "$target")"
    if [[ "$image" == assets/brands/* ]]; then
      magick "$workdir/$image" -trim +repage -resize 400x200 -quality 90 "$target"
    else
      magick "$workdir/$image" -resize '800x800>' -quality 90 "$target"
    fi
  done
}

import_brands() {
  for index in "${!BRAND_SLUGS[@]}"; do
    local source="$ASSETS_DIR/LOGOS MARCAS/Mesa de trabajo$((index + 1)).png"
    magick "$source" -trim +repage -resize 400x200 -quality 90 "$BRANDS_OUT/${BRAND_SLUGS[$index]}.webp"
  done
}

to_woff2() {
  "$FONT_PYTHON" -m fontTools.ttLib.woff2 compress -o "$2" "$1"
}

import_fonts() {
  local workdir
  workdir="$(mktemp -d)"
  trap 'rm -rf "$workdir"' RETURN
  unzip -q -o "$ASSETS_DIR/TIPOGRAFÍAS/DM_Sans.zip" -d "$workdir/dm-sans"
  unzip -q -o "$ASSETS_DIR/TIPOGRAFÍAS/coolvetica.zip" -d "$workdir/coolvetica"
  unzip -q -o "$ASSETS_DIR/TIPOGRAFÍAS/moon_get.zip" -d "$workdir/moon-get"
  to_woff2 "$workdir/dm-sans/DMSans-VariableFont_opsz,wght.ttf" "$FONTS_OUT/dm-sans-variable.woff2"
  to_woff2 "$workdir/dm-sans/DMSans-Italic-VariableFont_opsz,wght.ttf" "$FONTS_OUT/dm-sans-variable-italic.woff2"
  to_woff2 "$workdir/coolvetica/Coolvetica Rg.otf" "$LICENSED_FONTS_OUT/coolvetica-regular.woff2"
  to_woff2 "$workdir/moon-get/moon_get-Heavy.ttf" "$LICENSED_FONTS_OUT/moon-get-heavy.woff2"
}

import_icons
import_mascot
import_favicon
import_brands
import_wireframe_images
import_fonts
echo "Recursos importados en $PUBLIC_DIR"
