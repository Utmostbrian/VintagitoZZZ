import { apiRequest } from './apiClient';

/** Endpoints públicos del catálogo (TRD §4, RF-01 a RF-08). */
export const listStyles = () => apiRequest('/api/estilos');
export const listGarmentTypes = () => apiRequest('/api/tipos');
export const listProducts = (filters) => apiRequest('/api/productos', { query: filters });
export const listFeaturedProducts = () => apiRequest('/api/productos/destacados');
export const getProduct = (id) => apiRequest(`/api/productos/${encodeURIComponent(id)}`);
export const checkAvailability = (ids) =>
  apiRequest('/api/productos/disponibilidad', { method: 'POST', body: { ids } });
