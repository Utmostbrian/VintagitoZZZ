/**
 * Elimina segmentos de metadatos EXIF (marcador APP1 0xFFE1) de buffers de imágenes JPEG.
 * Si el buffer no es JPEG o no contiene APP1, devuelve el buffer intacto.
 */
export function stripExif(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return buffer;
  }

  // Verifica el marcador SOI (Start of Image) de JPEG: 0xFF, 0xD8
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }

  let offset = 2;
  const chunks = [buffer.subarray(0, 2)];

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const marker = buffer[offset + 1];

    // SOS (Start of Scan) o EOI (End of Image): resto de datos de compresión
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    if (offset + 4 > buffer.length) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > buffer.length) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Marcador APP1 (0xE1) corresponde a metadatos EXIF
    if (marker === 0xe1) {
      // Se omite este segmento de metadatos
      offset += 2 + length;
      continue;
    }

    chunks.push(buffer.subarray(offset, offset + 2 + length));
    offset += 2 + length;
  }

  return Buffer.concat(chunks);
}
