import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import AboutPage from './AboutPage';
import { renderCatalogRoute } from '@/features/catalog/testing';

describe('AboutPage (P-01, ¿Quiénes Somos?)', () => {
  it('muestra los textos de bloques.nosotros y el llamado al catálogo', async () => {
    const { nosotros } = db.site.bloques;
    renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });

    expect(await screen.findByRole('heading', { level: 1, name: nosotros.titulo })).toBeInTheDocument();
    expect(screen.getByText(nosotros.texto)).toBeInTheDocument();
    for (const section of nosotros.secciones) {
      expect(screen.getByRole('heading', { level: 2, name: section.titulo })).toBeInTheDocument();
      for (const image of section.imagenes) expect(screen.getByAltText(image.texto_alternativo)).toBeInTheDocument();
    }
    expect(screen.getByRole('heading', { level: 2, name: nosotros.llamado.titulo })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver Catálogo' })).toHaveAttribute('href', '/catalogo');
  });

  it('desde lg la página ocupa todo el ancho, sin lienzo centrado', async () => {
    const { nosotros } = db.site.bloques;
    renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });

    const page = (await screen.findByRole('heading', { level: 2, name: nosotros.llamado.titulo })).closest('.overflow-x-clip');
    expect(page).toHaveClass('lg:max-w-none', 'lg:px-0');
  });

  it('desde lg las fotos y la tarjeta del llamado crecen entre los márgenes del wireframe, sin centrarse en una caja fija', async () => {
    const { nosotros } = db.site.bloques;
    const { container } = renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });

    const firstPhoto = await screen.findByAltText(nosotros.secciones[0].imagenes[0].texto_alternativo);
    // Fotos a 229 px del borde izquierdo y 232 del derecho; la central sube en proporción a su alto.
    expect(firstPhoto.parentElement).toHaveClass('lg:ml-[229px]', 'lg:mr-[232px]', 'lg:max-w-none');
    expect(firstPhoto).toHaveAttribute('sizes', '(min-width: 1024px) 33vw, 38vw');
    const centerPhoto = screen.getByAltText(nosotros.secciones[0].imagenes[1].texto_alternativo);
    expect(centerPhoto).toHaveClass('lg:-translate-y-[7.3559%]');
    // Títulos y textos 6 px a la izquierda del centro, como en el SVG.
    expect(screen.getByRole('heading', { level: 2, name: nosotros.secciones[0].titulo })).toHaveClass('lg:-left-[6px]');
    const card = screen.getByRole('heading', { level: 2, name: nosotros.llamado.titulo }).parentElement.parentElement;
    expect(card).toHaveClass('lg:ml-[262px]', 'lg:mr-[273px]', 'lg:max-w-none');
    // Texto de la cabecera a 147 px del borde izquierdo y logo a 121 del derecho.
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('lg:ml-[147px]');
    expect(container.querySelector('img[src="/assets/mascot/logo-logosinfondo.webp"]')).toHaveClass('lg:right-[121px]');
    expect(container.innerHTML).not.toMatch(/lg:wf-cx-/);
  });

  it('asoma el gato detrás de la tarjeta del llamado, como en el wireframe', async () => {
    const { nosotros } = db.site.bloques;
    const { container } = renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });

    const card = (await screen.findByRole('heading', { level: 2, name: nosotros.llamado.titulo })).parentElement;
    const peekingCat = container.querySelector('img[src="/assets/mascot/gato-asomandose.webp"]');
    expect(peekingCat).toHaveAttribute('alt', '');
    expect(card.contains(peekingCat)).toBe(false);
    expect(card.previousElementSibling).toBe(peekingCat);
    expect(container.querySelector('img[src="/assets/mascot/pose13.webp"]')).toBeNull();
  });
});
