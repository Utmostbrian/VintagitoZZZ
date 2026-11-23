import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';

const headingClass = 'font-heading text-2xl uppercase';
const linkClass = 'inline-flex min-h-11 items-center text-xl hover:underline';

/** Pie negro con navegación, nosotros y perfiles sociales editables (RF-28). */
export function Footer() {
  const { data } = useSite();
  const profiles = data?.site.perfiles ?? [];
  return (
    <footer id="contacto" className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-14 sm:grid-cols-2 md:px-[118px] lg:grid-cols-[1fr_1fr_1fr_auto]">
        <nav aria-labelledby="footer-nav">
          <h2 id="footer-nav" className={headingClass}>
            Navegación
          </h2>
          <ul className="mt-3 space-y-1">
            <li><Link to="/" className={linkClass}>Inicio</Link></li>
            <li><Link to="/catalogo" className={linkClass}>Catálogo</Link></li>
            <li><Link to="/colecciones" className={linkClass}>Colecciones</Link></li>
            <li><a href="#contacto" className={linkClass}>Contacto</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-about">
          <h2 id="footer-about" className={headingClass}>
            Nosotros
          </h2>
          <ul className="mt-3 space-y-1">
            <li><Link to="/nosotros" className={linkClass}>Acerca de vintagitozzz</Link></li>
            <li><a href="#contacto" className={linkClass}>Contáctanos</a></li>
          </ul>
        </nav>
        <section aria-labelledby="footer-social">
          <h2 id="footer-social" className={headingClass}>
            Síguenos
          </h2>
          <ul className="mt-3 space-y-1">
            {profiles.map((profile) => (
              <li key={profile.plataforma}>
                <a href={profile.url} target="_blank" rel="noreferrer" className={`${linkClass} gap-3`}>
                  <Icon name={profile.plataforma} className="size-8" />
                  @{profile.usuario}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <img src="/assets/mascot/logo2.webp" alt="" width="220" height="220" loading="lazy" className="hidden size-[220px] justify-self-end lg:block" />
      </div>
    </footer>
  );
}
