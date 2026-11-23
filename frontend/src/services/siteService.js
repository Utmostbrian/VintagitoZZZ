import { apiRequest } from './apiClient';

/** Contenido de la landing, redes y registro de eventos (TRD 4.5, RF-12 a RF-14, RF-25). */
export const getSiteContent = () => apiRequest('/api/sitio');
export const listSocialPosts = () => apiRequest('/api/social/publicaciones');
export const trackEvent = (event) => apiRequest('/api/eventos', { method: 'POST', body: event, anonymous: true });
