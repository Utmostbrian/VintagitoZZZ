#!/usr/bin/env bash
# Sube a Cloudinary, con el CLI oficial (cld), las fotos de prendas y de la landing
# que lista seed/media-sources.json.
#
# Por qué así: el TRD (4.7) pide guardar en la base de datos la clave relativa del
# archivo y no la URL. Cada imagen se sube con public_id = <CLOUDINARY_FOLDER>/<clave>,
# de modo que el frontend arma la URL con la misma clave en cualquier entorno (dev,
# staging) cambiando solo la carpeta. Cloudinary acepta HEIC y entrega WebP o AVIF
# con f_auto, así que las fotos del celular se suben sin convertir.
#
# overwrite=false hace que volver a correr el script no duplique ni reemplace nada:
# las imágenes que ya existen se informan como "existente".
#
# Uso:
#   cld login                     # una vez, con la cuenta de Cloudinary del proyecto
#   ASSETS_DIR="/ruta/a/Assets" CLOUDINARY_FOLDER=vintagitozzz/dev scripts/cloudinary/upload-media.sh
#   ... --dry-run                 # muestra el plan sin subir
#
# Opcional: CLD_CONFIG=<nombre> usa una configuración guardada con `cld config -n`.
set -euo pipefail

: "${ASSETS_DIR:?Definir ASSETS_DIR con la ruta de la carpeta Assets del equipo UI}"
: "${CLOUDINARY_FOLDER:?Definir CLOUDINARY_FOLDER, por ejemplo vintagitozzz/dev}"
UPLOAD_CONCURRENCY="${UPLOAD_CONCURRENCY:-4}"
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MEDIA_SOURCES="$REPO_ROOT/seed/media-sources.json"
FOLDER="${CLOUDINARY_FOLDER#/}"
FOLDER="${FOLDER%/}"
CLD_ARGS=()
[[ -n "${CLD_CONFIG:-}" ]] && CLD_ARGS=(-C "$CLD_CONFIG")

list_uploads() {
  jq -r '.imagenes | to_entries[] | "\(.key)\t\(.value)"' "$MEDIA_SOURCES"
}

upload_one() {
  local key="$1" relative_path="$2"
  local source="$ASSETS_DIR/$relative_path"
  local public_id="$FOLDER/$key"
  if [[ ! -f "$source" ]]; then
    echo "error: no existe $source" >&2
    return 1
  fi
  local response
  if ! response="$(cld ${CLD_ARGS[@]+"${CLD_ARGS[@]}"} uploader upload "$source" \
      public_id="$public_id" overwrite=false resource_type=image tags=vintagitozzz,seed 2>&1)"; then
    echo "error: $public_id: $response" >&2
    return 1
  fi
  if grep -q '"existing": true' <<<"$response"; then
    echo "existente: $public_id"
  else
    echo "subida: $public_id"
  fi
}
export -f upload_one
export ASSETS_DIR FOLDER
export CLD_ARGS_SERIALIZED="${CLD_ARGS[*]:-}"

if [[ "${1:-}" == "--dry-run" ]]; then
  list_uploads | while IFS=$'\t' read -r key relative_path; do
    echo "$FOLDER/$key <- $ASSETS_DIR/$relative_path"
  done
  echo "$(list_uploads | wc -l | tr -d ' ') imágenes en el plan (sin subir)"
  exit 0
fi

command -v cld >/dev/null || { echo "Falta el CLI de Cloudinary: pip install cloudinary-cli" >&2; exit 1; }
cld ${CLD_ARGS[@]+"${CLD_ARGS[@]}"} admin ping >/dev/null || { echo "cld no tiene sesión: correr cld login" >&2; exit 1; }

# xargs reparte las subidas en UPLOAD_CONCURRENCY procesos para no saturar la API.
list_uploads | tr '\t\n' '\0\0' | xargs -0 -n 2 -P "$UPLOAD_CONCURRENCY" bash -c '
  CLD_ARGS=($CLD_ARGS_SERIALIZED)
  upload_one "$0" "$1"
'
