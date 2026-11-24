export function slugify(text) {
  return text
    .toString()
    .normalize('NFD') // Normalizar acentos
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Espacios a guiones
    .replace(/[^\w-]+/g, '') // Remover caracteres no permitidos
    .replace(/--+/g, '-'); // Múltiples guiones a uno
}
