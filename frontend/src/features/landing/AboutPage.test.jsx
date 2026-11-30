import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import AboutPage from './AboutPage';
import { renderCatalogRoute } from '@/features/catalog/testing';
import { PRESENCE_RISE_CLASS } from '@/hooks/usePresence';
import { siteUrl } from '@/components/seo/paths';
import { canonicalUrl, jsonLdOfType, metaContent } from '@/test/head';

const renderAbout = () => renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });
const callCard = (title) => screen.getByRole('heading', { level: 2, name: title }).parentElement.parentElement;

describe('AboutPage (P-01, ¿Quiénes Somos?)', () => {
  it('muestra los textos de bloques.nosotros y el llamado al catálogo', async () => {
    const { nosotros } = db.site.bloques;
    renderAbout();

    expect(await screen.findByRole('heading', { level: 1, name: nosotros.titulo })).toBeInTheDocument();
    expect(screen.getByText(nosotros.texto)).toBeInTheDocument();
    for (const section of nosotros.secciones) {
      expect(screen.getByRole('heading', { level: 2, name: section.titulo })).toBeInTheDocument();
      for (const image of section.imagenes) expect(screen.getByAltText(image.texto_alternativo)).toBeInTheDocument();
    }
    expect(screen.getByRole('heading', { level: 2, name: nosotros.llamado.titulo })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver Catálogo' })).toHaveAttribute('href', '/catalogo');
  });

  it('publica título, descripción, canónica y migas de bloques.nosotros para los buscadores', async () => {
    const { nosotros } = db.site.bloques;
    renderAbout();

    await screen.findByRole('heading', { level: 1, name: nosotros.titulo });
    expect(document.title).toContain(nosotros.titulo);
    expect(metaContent('name="description"')).toBe(nosotros.texto);
    expect(canonicalUrl()).toBe(siteUrl('/nosotros'));
    expect(jsonLdOfType('BreadcrumbList').itemListElement.at(-1)).toMatchObject({ name: nosotros.titulo, item: siteUrl('/nosotros') });
  });

  it('la página ocupa todo el ancho, sin lienzo centrado, y llega al pie con la separación de cada SVG', async () => {
    const { nosotros } = db.site.bloques;
    renderAbout();

    const page = (await screen.findByRole('heading', { level: 2, name: nosotros.llamado.titulo })).closest('.mobile-canvas');
    expect(page.className).not.toMatch(/max-w-|\bpx-/);
    expect(page).toHaveClass('lg:pb-[105px]', 'max-lg:pb-[173px]');
  });

  it('bajo lg dibuja el SVG móvil de 892 px, sin cortes intermedios', async () => {
    const { nosotros } = db.site.bloques;
    const { container } = renderAbout();

    const title = await screen.findByRole('heading', { level: 1, name: nosotros.titulo });
    expect(title).toHaveClass('max-lg:text-[59.5px]');
    expect(title.parentElement).toHaveClass('max-lg:ml-[54px]');
    expect(container.querySelector('img[src="/assets/mascot/logo-logosinfondo.webp"]')).toHaveClass('max-lg:right-[77px]', 'max-lg:w-[264px]');
    const [firstSection, secondSection] = nosotros.secciones;
    const firstPhoto = screen.getByAltText(firstSection.imagenes[0].texto_alternativo);
    expect(firstPhoto.parentElement).toHaveClass('max-lg:w-[742.924px]', 'max-lg:ml-[54px]');
    expect(firstPhoto).toHaveAttribute('sizes', '(min-width: 1024px) 33vw, 32vw');
    expect(screen.getByAltText(secondSection.imagenes[0].texto_alternativo).parentElement).toHaveClass('max-lg:ml-[62.986px]');
    expect(screen.getByRole('heading', { level: 2, name: firstSection.titulo })).toHaveClass('max-lg:text-[55.76px]');
    const card = callCard(nosotros.llamado.titulo);
    expect(card).toHaveClass('max-lg:mx-[38px]');
    expect(screen.getByRole('link', { name: 'Ver Catálogo' })).toHaveClass('max-lg:text-[27.05px]!');
    expect(container.querySelector('img[src="/assets/mascot/gato-asomandose.webp"]')).toHaveClass('max-lg:w-[221.43px]');
    const pageClasses = [...container.querySelectorAll('[class]')].filter((element) => element.tagName !== 'A').map((element) => element.className);
    expect(pageClasses.join(' ')).not.toMatch(/\b(sm|md):/);
  });

  it('solo el contenido se dibuja en el lienzo móvil de 892 px; el aviso de carga queda a escala 1', async () => {
    const { nosotros } = db.site.bloques;
    renderAbout();

    expect(screen.getByRole('status').closest('.mobile-canvas')).toBeNull();
    const canvas = (await screen.findByRole('heading', { level: 1, name: nosotros.titulo })).closest('.mobile-canvas');
    expect(canvas).toHaveClass('max-lg:pt-[141px]', 'lg:pt-[100.5px]');
    expect(canvas.parentElement).toHaveClass('overflow-x-clip');
  });

  it('«Ver Catálogo» amplía su área táctil a 44 px reales sin cambiar el botón del wireframe', async () => {
    renderAbout();

    expect(await screen.findByRole('link', { name: 'Ver Catálogo' })).toHaveClass('tap-area', 'max-lg:min-h-[49.21px]');
  });

  it('cabecera, secciones y llamado entran con la subida común de la interfaz', async () => {
    const { nosotros } = db.site.bloques;
    renderAbout();

    const blocks = [
      (await screen.findByRole('heading', { level: 1 })).closest('header'),
      ...nosotros.secciones.map((section) => screen.getByRole('heading', { level: 2, name: section.titulo }).closest('section')),
      callCard(nosotros.llamado.titulo),
    ];
    for (const block of blocks) expect(block).toHaveClass(...PRESENCE_RISE_CLASS.split(' '));
  });

  it('desde lg las fotos y la tarjeta del llamado crecen entre los márgenes del wireframe, sin centrarse en una caja fija', async () => {
    const { nosotros } = db.site.bloques;
    const { container } = renderAbout();

    const firstPhoto = await screen.findByAltText(nosotros.secciones[0].imagenes[0].texto_alternativo);
    // Fotos a 229 px del borde izquierdo y 232 del derecho; la central sube en proporción a su alto.
    expect(firstPhoto.parentElement).toHaveClass('lg:ml-[229px]', 'lg:mr-[232px]');
    const centerPhoto = screen.getByAltText(nosotros.secciones[0].imagenes[1].texto_alternativo);
    expect(centerPhoto).toHaveClass('-translate-y-[7.3559%]');
    // Títulos y textos 6 px a la izquierda del centro, como en el SVG.
    expect(screen.getByRole('heading', { level: 2, name: nosotros.secciones[0].titulo })).toHaveClass('lg:-left-[6px]', 'lg:leading-[60px]');
    expect(screen.getByRole('heading', { level: 2, name: nosotros.llamado.titulo })).toHaveClass('lg:leading-[48.6px]');
    const card = callCard(nosotros.llamado.titulo);
    expect(card).toHaveClass('lg:ml-[262px]', 'lg:mr-[273px]', 'lg:mt-[308.5px]');
    // Texto de la cabecera a 147 px del borde izquierdo y logo a 121 del derecho.
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('lg:ml-[147px]');
    expect(container.querySelector('img[src="/assets/mascot/logo-logosinfondo.webp"]')).toHaveClass('lg:right-[121px]');
    expect(container.innerHTML).not.toMatch(/lg:wf-cx-/);
  });

  it('asoma el gato detrás de la tarjeta del llamado, como en el wireframe', async () => {
    const { nosotros } = db.site.bloques;
    const { container } = renderAbout();

    const card = (await screen.findByRole('heading', { level: 2, name: nosotros.llamado.titulo })).parentElement;
    const peekingCat = container.querySelector('img[src="/assets/mascot/gato-asomandose.webp"]');
    expect(peekingCat).toHaveAttribute('alt', '');
    expect(card.contains(peekingCat)).toBe(false);
    expect(card.previousElementSibling).toBe(peekingCat);
    expect(peekingCat).toHaveClass('lg:w-[261px]');
    expect(container.querySelector('img[src="/assets/mascot/pose13.webp"]')).toBeNull();
  });
});
