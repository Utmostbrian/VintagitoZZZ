import { Outlet } from 'react-router';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from '@/features/catalog/ProductModal';
import { useScrollToHash } from '@/hooks/useScrollToHash';
import { CookieNotice } from './CookieNotice';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

const isLivePreview = () => window.self !== window.top;

export function PublicLayout() {
  useScrollToHash();
  return (
    <SiteProvider>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
        Saltar al contenido
      </a>
      {!isLivePreview() && <CookieNotice />}
      <Navbar />
      <main id="contenido">
        <Outlet />
      </main>
      <Footer />
      <ProductModal />
    </SiteProvider>
  );
}
