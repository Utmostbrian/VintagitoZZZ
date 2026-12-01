import { ROLES } from '@/context/AuthContext';

/**
 * Las secciones del panel (TRD §2, «Capa de interfaz»; PRD RF-15 a RF-28) con el
 * nombre que usa el diseño en el menú lateral. Una sola fuente para menú, rutas y permisos.
 */
export const ADMIN_SECTIONS = [
  { path: '', label: 'Inicio', icon: 'home', roles: [ROLES.admin] },
  { path: 'mi-pagina', label: 'Mi página', icon: 'layout', roles: [ROLES.admin] },
  { path: 'chat-ia', label: 'Chat IA', icon: 'message', roles: [ROLES.admin] },
  { path: 'inventario', label: 'Inventario', icon: 'cube', roles: [ROLES.admin, ROLES.curator] },
  { path: 'finanzas', label: 'Finanzas', icon: 'bar-chart', roles: [ROLES.admin] },
  { path: 'pedidos', label: 'Pedidos', icon: 'shopping-cart', roles: [ROLES.admin] },
  { path: 'clientes', label: 'Clientes', icon: 'heart', roles: [ROLES.admin] },
  { path: 'redes-sociales', label: 'Redes sociales', icon: 'share', roles: [ROLES.admin] },
  { path: 'documentos', label: 'Documentos', icon: 'lock', roles: [ROLES.admin] },
  { path: 'prediccion', label: 'Predicción', icon: 'trending-up', roles: [ROLES.admin] },
];

export const sectionsForRole = (role) => ADMIN_SECTIONS.filter((section) => section.roles.includes(role));

export const homePathForRole = (role) => `/admin/${sectionsForRole(role)[0]?.path ?? ''}`.replace(/\/$/, '');
