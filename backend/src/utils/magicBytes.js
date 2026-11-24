// Firmas de bytes magicos para validacion de tipo de archivo
const FIRMAS = [
  {
    mime: 'image/jpeg',
    extension: 'jpg',
    bytes: [0xFF, 0xD8, 0xFF],
    offset: 0,
  },
  {
    mime: 'image/png',
    extension: 'png',
    bytes: [0x89, 0x50, 0x4E, 0x47],
    offset: 0,
  },
  {
    mime: 'image/webp',
    extension: 'webp',
    // RIFF....WEBP
    bytes: [0x52, 0x49, 0x46, 0x46],
    offset: 0,
    bytesExtra: [0x57, 0x45, 0x42, 0x50],
    offsetExtra: 8,
  },
  {
    mime: 'application/pdf',
    extension: 'pdf',
    bytes: [0x25, 0x50, 0x44, 0x46],
    offset: 0,
  },
];

/**
 * Detecta el tipo de archivo inspeccionando los bytes magicos del buffer.
 * @param {Buffer} buffer - Buffer con al menos los primeros 12 bytes del archivo.
 * @returns {{ mime: string, extension: string } | null}
 */
export function detectarTipoArchivo(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  for (const firma of FIRMAS) {
    const coincidePrimario = firma.bytes.every(
      (byte, i) => buffer[firma.offset + i] === byte
    );

    if (!coincidePrimario) continue;

    // Verificacion adicional para WebP (bytes en offset 8)
    if (firma.bytesExtra) {
      const coincideExtra = firma.bytesExtra.every(
        (byte, i) => buffer[firma.offsetExtra + i] === byte
      );
      if (!coincideExtra) continue;
    }

    return { mime: firma.mime, extension: firma.extension };
  }

  return null;
}
