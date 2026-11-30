// Sin dependencias: la tienda la importa por @vintagitozzz/database/phone.
const PHONE_SEPARATORS = /[\s\-+().]/g;

/** Deja solo los dígitos para que un mismo número sea un solo cliente (TRD §3, customers.telefono). */
export const normalizePhone = (phone) => phone.replace(PHONE_SEPARATORS, '');
