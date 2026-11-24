import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from '@/features/catalog/ProductModal';
import { useScrollToHash } from '@/hooks/useScrollToHash';
import { BrowsingNotice } from './BrowsingNotice';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

const isLivePreview = () => window.self !== window.top;

export function PublicLayout() {
  useScrollToHash();
  useEffect(() => {
    // En la vista en vivo del panel la barra del wireframe se dibuja fuera del iframe (PreviewScrollbar).
    if (isLivePreview()) document.documentElement.dataset.livePreview = '';
  }, []);
  return (
    <SiteProvider>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
        Saltar al contenido
      </a>
      {!isLivePreview() && <BrowsingNotice />}
      <Navbar />
      <main id="contenido" className="[&>*]:animate-fade-in">
        <Outlet />
      </main>
      <Footer />
      <ProductModal />
    </SiteProvider>
  );
}
