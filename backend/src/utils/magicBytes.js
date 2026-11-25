const MIN_HEADER_BYTES = 12;

// Firmas de los formatos aceptados; WebP lleva "RIFF" al inicio y "WEBP" en el byte 8.
const SIGNATURES = [
  { mime: 'image/jpeg', extension: 'jpg', parts: [{ offset: 0, bytes: [0xFF, 0xD8, 0xFF] }] },
  { mime: 'image/png', extension: 'png', parts: [{ offset: 0, bytes: [0x89, 0x50, 0x4E, 0x47] }] },
  {
    mime: 'image/webp',
    extension: 'webp',
    parts: [{ offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }, { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }],
  },
  { mime: 'application/pdf', extension: 'pdf', parts: [{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }] },
];

const matchesPart = (buffer, { offset, bytes }) => bytes.every((byte, index) => buffer[offset + index] === byte);

/** Tipo real del archivo según sus primeros bytes, o null si no es un formato aceptado. */
export function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < MIN_HEADER_BYTES) return null;
  const signature = SIGNATURES.find(({ parts }) => parts.every((part) => matchesPart(buffer, part)));
  return signature ? { mime: signature.mime, extension: signature.extension } : null;
}
