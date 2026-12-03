import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from '@/features/catalog/ProductModal';
import { useScrollToHash } from '@/hooks/useScrollToHash';
import { BrowsingNotice } from './BrowsingNotice';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { SwipeBetweenPages } from './SwipeBetweenPages';

const isLivePreview = () => window.self !== window.top;

export function PublicLayout() {
  // La 404 se dibuja sola, sin barra ni pie (cambio 41); la pide NotFound por el contexto del Outlet.
  const [chromeHidden, setChromeHidden] = useState(false);
  const { pathname } = useLocation();
  useScrollToHash();
  useEffect(() => {
    // En la vista en vivo del panel la barra del wireframe se dibuja fuera del iframe (PreviewScrollbar).
    if (isLivePreview()) document.documentElement.dataset.livePreview = '';
  }, []);
  return (
    <SiteProvider>
      {/* En la vista en vivo del panel el gesto no saca de la página que se está editando. */}
      {!isLivePreview() && <SwipeBetweenPages />}
      {!chromeHidden && (
        <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
          Saltar al contenido
        </a>
      )}
      {!isLivePreview() && <BrowsingNotice />}
      {!chromeHidden && <Navbar />}
      <main id="contenido" className="[&>*]:animate-fade-in">
        {/* Una página nueva entra con el fundido aunque la ruta sea la misma (de una colección a otra); la ficha va en
            ?prenda y no cambia la ruta, así la página de abajo no se vuelve a montar. */}
        <Outlet key={pathname} context={{ setChromeHidden }} />
      </main>
      {!chromeHidden && <Footer />}
      <ProductModal />
    </SiteProvider>
  );
}
