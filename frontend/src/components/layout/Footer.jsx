import { Link } from 'react-router';
import { useSite } from '@/context/SiteContext';

const headingClass = 'font-heading text-2xl uppercase';
const linkClass = 'inline-flex min-h-11 items-center text-xl hover:underline';
const listSpacing = 'mt-3 space-y-2 lg:space-y-[7px]';
const listClass = `${listSpacing} lg:mt-[12px]`;
// En el wireframe los íconos sociales empiezan 3 px más arriba que el texto de las otras columnas.
const socialListClass = `${listSpacing} lg:mt-[9px]`;

/** Pie negro con navegación, nosotros y perfiles sociales editables (RF-28). */
export function Footer() {
  const { data } = useSite();
  const profiles = data?.site.perfiles ?? [];
  return (
    <footer id="contacto" className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-14 sm:grid-cols-2 lg:h-[365px] lg:grid-cols-[minmax(0,284px)_minmax(0,286.6px)_minmax(0,393.86px)_238px] lg:gap-0 lg:pt-[58px] lg:pr-0 lg:pb-0 lg:pl-[120.55px]">
        <nav aria-labelledby="footer-nav">
          <h2 id="footer-nav" className={headingClass}>
            Navegación
          </h2>
          <ul className={listClass}>
            <li><Link to="/" className={linkClass}>Inicio</Link></li>
            <li><Link to="/catalogo" className={linkClass}>Catálogo</Link></li>
            <li><Link to="/#colecciones" className={linkClass}>Colecciones</Link></li>
            <li><a href="#contacto" className={linkClass}>Contacto</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-about">
          <h2 id="footer-about" className={headingClass}>
            Nosotros
          </h2>
          <ul className={listClass}>
            <li><Link to="/nosotros" className={linkClass}>Acerca de vintagitozzz</Link></li>
            <li><a href="#contacto" className={linkClass}>Contáctanos</a></li>
          </ul>
        </nav>
        <section aria-labelledby="footer-social">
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
        <div className="relative hidden h-[219px] w-[238px] overflow-hidden lg:mt-[9px] lg:block">
          <img src="/assets/mascot/logo2.webp" alt="" width="360" height="360" loading="lazy" className="absolute top-[-68px] left-[-62px] w-[360px] max-w-none" />
        </div>
      </div>
    </footer>
  );
}
