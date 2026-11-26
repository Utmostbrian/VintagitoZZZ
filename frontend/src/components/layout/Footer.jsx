import { Link, useLocation } from 'react-router';
import { useSite } from '@/context/SiteContext';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';

const headingClass = 'font-heading text-2xl uppercase';
const linkClass = 'inline-flex min-h-11 items-center text-xl hover:underline';
const listSpacing = 'mt-3 space-y-2 lg:space-y-[7px]';
const listClass = `${listSpacing} lg:mt-[12px]`;
// En el wireframe los íconos sociales empiezan 3 px más arriba que el texto de las otras columnas.
const socialListClass = `${listSpacing} lg:mt-[9px]`;
// Desde lg cada columna mide lo que su grupo del SVG Home y su centro cae en la misma fracción del ancho.
const columnClass = 'lg:absolute lg:top-[58px] lg:whitespace-nowrap';

/** Enlace del pie: llega a su destino con desplazamiento animado (cambio 37). */
function FooterLink({ to, children }) {
  return (
    <Link to={to} state={SMOOTH_SCROLL_STATE} className={linkClass}>
      {children}
    </Link>
  );
}

/** Pie negro con navegación, nosotros y perfiles sociales editables (RF-28). */
export function Footer() {
  const { data } = useSite();
  const profiles = data?.site.perfiles ?? [];
  // Un enlace solo con fragmento perdería la búsqueda (?tipo=) de la página actual.
  const contactLink = { search: useLocation().search, hash: '#contacto' };
  return (
    <footer id="contacto" className="bg-ink text-paper">
      <div className="grid gap-10 px-6 py-14 sm:grid-cols-2 lg:relative lg:block lg:h-[365px] lg:p-0">
        <nav aria-labelledby="footer-nav" className={`${columnClass} lg:w-[130px] lg:wf-cx-186`}>
          <h2 id="footer-nav" className={headingClass}>
            Navegación
          </h2>
          <ul className={listClass}>
            <li><FooterLink to="/">Inicio</FooterLink></li>
            <li><FooterLink to="/catalogo">Catálogo</FooterLink></li>
            <li><FooterLink to="/#colecciones">Colecciones</FooterLink></li>
            <li><FooterLink to={contactLink}>Redes sociales</FooterLink></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-about" className={`${columnClass} lg:w-[197.25px] lg:wf-cx-503.25`}>
          <h2 id="footer-about" className={headingClass}>
            Nosotros
          </h2>
          <ul className={listClass}>
            <li><FooterLink to="/nosotros">Acerca de vintagitozzz</FooterLink></li>
            <li><FooterLink to={contactLink}>Contáctanos</FooterLink></li>
          </ul>
        </nav>
        <section aria-labelledby="footer-social" className={`${columnClass} lg:w-[181px] lg:wf-cx-781.5`}>
          <h2 id="footer-social" className={headingClass}>
            Síguenos
          </h2>
          <ul className={socialListClass}>
            {profiles.map((profile) => (
              <li key={profile.plataforma}>
                <a href={profile.url} target="_blank" rel="noreferrer" className={`${linkClass} gap-5`}>
                  <span className="flex w-[31px] justify-center">
                    <img src={`/assets/social/${profile.plataforma}.webp`} alt="" height="31" className="h-[31px] w-auto" />
                  </span>
                  @{profile.usuario}
                </a>
              </li>
            ))}
          </ul>
        </section>
        {/* El wireframe recorta el logotipo a 238 × 219 desde una imagen de 360 px desplazada (−62, −68). */}
        <div className="relative hidden h-[219px] w-[238px] overflow-hidden lg:absolute lg:top-[69px] lg:block lg:wf-cx-1204">
          <img src="/assets/mascot/logo2.webp" alt="" width="360" height="360" loading="lazy" className="absolute top-[-68px] left-[-62px] w-[360px] max-w-none" />
        </div>
      </div>
    </footer>
  );
}
