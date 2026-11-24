#!/bin/bash
# Script de Respaldo Diario de MongoDB Atlas M0 (TRD v1.4, RNF-08)
# Retención rotativa de 7 días

set -e

FECHA=$(date +"%Y%m%d_%H%M%S")
DESTINO="./backups"
NOMBRE_ARCHIVO="vintagitozzz_backup_${FECHA}.archive.gz"

mkdir -p "$DESTINO"

if [ -z "$MONGODB_URI" ]; then
  echo "Error: MONGODB_URI no está configurada."
  exit 1
fi

echo "Iniciando respaldo de MongoDB Atlas..."
mongodump --uri="$MONGODB_URI" --archive="${DESTINO}/${NOMBRE_ARCHIVO}" --gzip

echo "Respaldo generado exitosamente: ${DESTINO}/${NOMBRE_ARCHIVO}"

# Rotación: Eliminar respaldos con más de 7 días
find "$DESTINO" -name "vintagitozzz_backup_*.archive.gz" -mtime +7 -delete
echo "Rotación de respaldos completada (retención de 7 días)."
