import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import AboutPage from './AboutPage';
import { renderPublicPage } from './testUtils';

describe('AboutPage (P-01, ¿Quiénes Somos?)', () => {
  it('muestra los textos de bloques.nosotros y el llamado al catálogo', async () => {
    const { nosotros } = db.site.bloques;
    renderPublicPage(<AboutPage />, '/nosotros');

    expect(await screen.findByRole('heading', { level: 1, name: nosotros.titulo })).toBeInTheDocument();
    expect(screen.getByText(nosotros.texto)).toBeInTheDocument();
    for (const section of nosotros.secciones) {
      expect(screen.getByRole('heading', { level: 2, name: section.titulo })).toBeInTheDocument();
      for (const image of section.imagenes) expect(screen.getByAltText(image.texto_alternativo)).toBeInTheDocument();
    }
    expect(screen.getByRole('heading', { level: 2, name: nosotros.llamado.titulo })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver Catálogo' })).toHaveAttribute('href', '/catalogo');
  });
});
