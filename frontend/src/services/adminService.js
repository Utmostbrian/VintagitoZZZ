import { apiRequest } from './apiClient';

/** Endpoints del panel (TRD §4, «Endpoints del panel»). Exigen sesión y rol en el servidor. */
const resource = (path) => ({
  list: (query) => apiRequest(path, { query }),
  get: (id) => apiRequest(`${path}/${encodeURIComponent(id)}`),
  create: (body) => apiRequest(path, { method: 'POST', body }),
  update: (id, body) => apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  remove: (id) => apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
});

export const getDashboard = (query) => apiRequest('/api/admin/dashboard', { query });

export const adminProducts = resource('/api/admin/productos');
export const adminStyles = resource('/api/admin/estilos');
export const adminCollections = resource('/api/admin/colecciones');
export const adminGarmentTypes = resource('/api/admin/tipos');
export const adminOrders = resource('/api/admin/pedidos');
export const adminCustomers = resource('/api/admin/clientes');
export const adminDocuments = resource('/api/admin/documentos');

/** Documentos privados en Cloudinary (type: authenticated): el servidor devuelve una URL firmada de 5 minutos (TRD v1.4 4.7). */
export const getDocumentDownloadUrl = (id) => apiRequest(`/api/admin/documentos/${encodeURIComponent(id)}`);

export const uploadDocument = ({ file, ...link }) => {
  const form = new FormData();
  form.append('archivo', file);
  Object.entries(link).forEach(([key, value]) => value && form.append(key, value));
  return apiRequest('/api/admin/documentos', { method: 'POST', body: form });
};
export const adminSocialProfiles = resource('/api/admin/redes/perfiles');

export const uploadProductImage = (file) => {
  const form = new FormData();
  form.append('archivo', file);
  return apiRequest('/api/admin/productos/imagenes', { method: 'POST', body: form });
};

export const getReport = (type, query) => apiRequest(`/api/admin/reportes/${type}`, { query });
export const exportReportCsv = (type, query) =>
  apiRequest(`/api/admin/reportes/${type}`, { query: { ...query, formato: 'csv' } });

export const importSalesCsv = (file) => {
  const form = new FormData();
  form.append('archivo', file);
  return apiRequest('/api/admin/importar/ventas', { method: 'POST', body: form });
};

/** Última predicción semanal guardada y su reentrenamiento en el servicio de IA (RF-23, TRD §4.4). */
export const getForecast = () => apiRequest('/api/admin/predicciones');
export const trainForecast = () => apiRequest('/api/admin/predicciones/entrenar', { method: 'POST' });

export const askAssistant = (mensaje, historial = []) =>
  apiRequest('/api/admin/asistente', { method: 'POST', body: { mensaje, historial } });

export const replaceSiteImage = (block, { file, altText }) => {
  const form = new FormData();
  form.append('archivo', file);
  form.append('texto_alternativo', altText);
  return apiRequest(`/api/admin/sitio/imagenes/${encodeURIComponent(block)}`, { method: 'PUT', body: form });
};

/** Contenido editable de la portada, incluidas las colecciones ocultas y los límites (P-14). */
export const getSiteAdmin = () => apiRequest('/api/admin/sitio');

export const updateSiteContent = (content) => apiRequest('/api/admin/sitio', { method: 'PATCH', body: content });
