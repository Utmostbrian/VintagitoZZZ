import { createContext, useContext } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { listStyles } from '@/services/productService';
import { getSiteContent } from '@/services/siteService';

const SiteContext = createContext(null);

const loadSiteData = () => Promise.all([getSiteContent(), listStyles()]).then(([site, styles]) => ({ site, styles }));

/**
 * Contenido editable de la tienda (landing, perfiles, estilos) cargado una vez para toda
 * la parte pública: Navbar, Footer y landing leen la misma respuesta.
 */
export function SiteProvider({ children }) {
  const state = useAsync(loadSiteData, []);
  return <SiteContext.Provider value={state}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const state = useContext(SiteContext);
  if (!state) throw new Error('useSite debe usarse dentro de SiteProvider');
  return state;
}
