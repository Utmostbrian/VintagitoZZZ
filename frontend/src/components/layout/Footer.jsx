import { Link, useLocation } from 'react-router';
import { useSite } from '@/context/SiteContext';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';

// Bajo lg las medidas son del lienzo de 892 px de «01 · Home — MÓVIL»: títulos de 38 px subrayados con una raya
// blanca de 224 px y enlaces de 34 px a paso fijo de 63,7 px (el wireframe varía hasta 6 px entre filas).
const headingClass =
  'font-heading uppercase max-lg:w-[224px] max-lg:border-b-2 max-lg:border-paper max-lg:pt-[5px] max-lg:pb-[4.6px] max-lg:text-[38px] max-lg:leading-none lg:text-2xl';
const linkClass = 'inline-flex items-center hover:underline active:underline max-lg:h-[63.7px] max-lg:text-[34px] lg:min-h-11 lg:text-xl';
const listSpacing = 'lg:space-y-[7px]';
const listClass = `${listSpacing} max-lg:mt-[19px] max-lg:pl-px lg:mt-[12px]`;
// En el wireframe los íconos sociales empiezan 3 px más arriba que el texto de las otras columnas; en el móvil, 3 px
// más a la derecha y 9 px más abajo.
const socialListClass = `${listSpacing} max-lg:mt-[28px] max-lg:pl-[3px] lg:mt-[9px]`;
// Desde lg cada columna mide lo que su grupo del SVG Home y su centro cae en la misma fracción del ancho; bajo lg
// van apiladas a la izquierda en el orden del wireframe (Navegación, Síguenos, Nosotros).
const columnClass = 'absolute max-lg:left-[55px] lg:top-[58px] lg:whitespace-nowrap';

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
    <footer id="contacto" className="mobile-canvas bg-ink text-paper [anchor-name:--site-footer]">
      <div className="relative h-[1142px] lg:h-[365px]">
        <nav aria-labelledby="footer-nav" className={`${columnClass} max-lg:top-[104px] lg:w-[130px] lg:wf-cx-186`}>
          <h2 id="footer-nav" className={headingClass}>
            Navegación
          </h2>
          <ul className={listClass}>
            <li><FooterLink to="/">Inicio</FooterLink></li>
            <li><FooterLink to="/catalogo">Catálogo</FooterLink></li>
            <li><FooterLink to="/#colecciones">Colecciones</FooterLink></li>
            <li>
              <FooterLink to={contactLink}>
                <span className="lg:hidden">Contacto</span>
                <span className="max-lg:hidden">Redes sociales</span>
              </FooterLink>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-about" className={`${columnClass} max-lg:top-[831px] lg:w-[197.25px] lg:wf-cx-503.25`}>
          <h2 id="footer-about" className={headingClass}>
            Nosotros
          </h2>
          <ul className={listClass}>
            <li><FooterLink to="/nosotros">Acerca de vintagitozzz</FooterLink></li>
            <li><FooterLink to={contactLink}>Contáctanos</FooterLink></li>
          </ul>
        </nav>
        <section aria-labelledby="footer-social" className={`${columnClass} max-lg:top-[522px] lg:w-[181px] lg:wf-cx-781.5`}>
          <h2 id="footer-social" className={headingClass}>
            Síguenos
          </h2>
          <ul className={socialListClass}>
            {profiles.map((profile) => (
              <li key={profile.plataforma}>
                <a href={profile.url} target="_blank" rel="noreferrer" className={`${linkClass} gap-5 max-lg:h-[82.5px] max-lg:gap-[29px]`}>
                  <span className="flex w-[31px] justify-center max-lg:w-[49.2px]">
                    <img src={`/assets/social/${profile.plataforma}.webp`} alt="" height="31" className="h-[31px] w-auto max-lg:h-[49.2px]" />
                  </span>
                  @{profile.usuario}
                </a>
              </li>
            ))}
          </ul>
        </section>
        {/* El wireframe recorta el logotipo a 238 × 219 desde una imagen de 360 px desplazada (−62, −68); el móvil usa
            el mismo recorte a 217 × 200. */}
        <div className="absolute h-[219px] w-[238px] overflow-hidden max-lg:top-[834px] max-lg:left-[605px] max-lg:origin-top-left max-lg:scale-[0.9118] lg:top-[69px] lg:wf-cx-1204">
          <img src="/assets/mascot/logo2.webp" alt="" width="360" height="360" loading="lazy" className="absolute top-[-68px] left-[-62px] w-[360px] max-w-none" />
        </div>
      </div>
    </footer>
  );
}
