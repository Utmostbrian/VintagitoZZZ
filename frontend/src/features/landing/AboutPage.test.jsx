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

  it('dibuja la página sobre el lienzo de 1440 px del wireframe, centrado', async () => {
    const { nosotros } = db.site.bloques;
    renderCatalogRoute({ path: '*', element: <AboutPage />, url: '/nosotros' });

    const page = (await screen.findByRole('heading', { level: 2, name: nosotros.llamado.titulo })).closest('.overflow-x-clip');
    expect(page).toHaveClass('mx-auto', 'lg:max-w-canvas');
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
