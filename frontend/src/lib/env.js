/**
 * Configuración del frontend leída de variables VITE_* (ver frontend/.env.example).
 * Centralizar la lectura evita que los componentes conozcan nombres de variables
 * y permite fallar temprano si falta una obligatoria.
 */
function readRequired(name) {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (ver frontend/.env.example)`);
  return value;
}

export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? '',
  siteUrl: readRequired('VITE_SITE_URL').replace(/\/+$/, ''),
  apiMock: import.meta.env.VITE_API_MOCK === 'true',
  apiTimeoutMs: Number(readRequired('VITE_API_TIMEOUT_MS')),
  uploadMaxMb: Number(readRequired('VITE_UPLOAD_MAX_MB')),
  docsMaxMb: Number(readRequired('VITE_DOCS_MAX_MB')),
  cloudinaryCloudName: readRequired('VITE_CLOUDINARY_CLOUD_NAME'),
  cloudinaryFolder: readRequired('VITE_CLOUDINARY_FOLDER').replace(/^\/+|\/+$/g, ''),
  currencyCode: readRequired('VITE_CURRENCY_CODE'),
  locale: readRequired('VITE_LOCALE'),
  ga4MeasurementId: import.meta.env.VITE_GA4_MEASUREMENT_ID ?? '',
  mockWhatsappPhone: import.meta.env.VITE_MOCK_WHATSAPP_PHONE ?? '',
  mockReservationMinutes: Number(import.meta.env.VITE_MOCK_RESERVA_MINUTOS ?? 0),
  mockAdminPassword: import.meta.env.VITE_MOCK_ADMIN_PASSWORD ?? '',
};
