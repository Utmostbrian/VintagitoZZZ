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
COLLECTIONS_OUT="$PUBLIC_DIR/assets/collections"
FONTS_OUT="$PUBLIC_DIR/fonts"
# Coolvetica y Moon Get: fuentes de display del diseño, uso autorizado solo para este proyecto universitario.
LICENSED_FONTS_OUT="$PUBLIC_DIR/fonts/licensed"
# Lado mayor de las imágenes rasterizadas: el doble del gato más grande que dibuja un wireframe (576 px en la
# portada), para que se vea nítido en pantallas de densidad 2. Las imágenes más chicas no se agrandan.
MAX_IMAGE_SIDE=1200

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
        -resize "${MAX_IMAGE_SIDE}x${MAX_IMAGE_SIDE}>" -quality 90 "$MASCOT_OUT/$name.webp"
    else
      magick "$image" -resize "${MAX_IMAGE_SIDE}x${MAX_IMAGE_SIDE}>" -quality 90 "$MASCOT_OUT/$name.webp"
    fi
  done
}

# Trazos vectoriales de la mascota (la X a mano del cierre): se copian tal cual con nombre ASCII.
import_mascot_vectors() {
  for vector in "$ASSETS_DIR"/MASCOTA/*.svg; do
    [[ "$(basename "$vector")" == ._* ]] && continue
    cp "$vector" "$MASCOT_OUT/$(to_kebab_ascii "$(basename "$vector" .svg)").svg"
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

# Huellas, gatos e íconos sociales solo vienen incrustados en los SVG de los wireframes.
import_wireframe_images() {
  local workdir
  workdir="$(mktemp -d)"
  trap 'rm -rf "$workdir"' RETURN
  python3 "$REPO_ROOT/scripts/assets/extract-wireframe-images.py" "$ASSETS_DIR" "$workdir"
  (cd "$workdir" && find assets -name '*.png') | while read -r image; do
    local target="$PUBLIC_DIR/${image%.png}.webp"
    mkdir -p "$(dirname "$target")"
    magick "$workdir/$image" -resize "${MAX_IMAGE_SIDE}x${MAX_IMAGE_SIDE}>" -quality 90 "$target"
  done
}

import_brands() {
  python3 "$REPO_ROOT/scripts/assets/brand-logos.py" "$ASSETS_DIR" "$BRANDS_OUT"
}

import_collection_banners() {
  python3 "$REPO_ROOT/scripts/assets/collection-banners.py" "$ASSETS_DIR" "$COLLECTIONS_OUT"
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
import_mascot_vectors
import_favicon
import_brands
import_collection_banners
import_wireframe_images
import_fonts
echo "Recursos importados en $PUBLIC_DIR"
