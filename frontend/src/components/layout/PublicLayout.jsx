import { Outlet } from 'react-router';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from '@/features/catalog/ProductModal';
import { CookieNotice } from './CookieNotice';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function PublicLayout() {
  return (
    <SiteProvider>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido">
        <Outlet />
      </main>
      <Footer />
      <ProductModal />
      <CookieNotice />
    </SiteProvider>
  );
}
