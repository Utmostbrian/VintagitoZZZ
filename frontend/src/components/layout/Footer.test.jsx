import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SiteProvider } from '@/context/SiteContext';
import { db } from '@/mocks/db';
import { Footer } from './Footer';

const renderFooter = () =>
  render(
    <MemoryRouter>
      <SiteProvider>
        <Footer />
      </SiteProvider>
    </MemoryRouter>,
  );

describe('Footer', () => {
  it('«Colecciones» lleva a la sección de colecciones del inicio (cambio 7)', () => {
    renderFooter();
    const navigation = screen.getByRole('navigation', { name: 'Navegación' });
    expect(within(navigation).getByRole('link', { name: 'Colecciones' })).toHaveAttribute('href', '/#colecciones');
  });

  it('muestra cada perfil social con el logo de la red del equipo UI (RF-28)', async () => {
    renderFooter();
    for (const profile of db.site.perfiles) {
      const link = await screen.findByRole('link', { name: `@${profile.usuario}` });
      expect(link).toHaveAttribute('href', profile.url);
      expect(link.querySelector('img')).toHaveAttribute('src', `/assets/social/${profile.plataforma}.webp`);
    }
  });
});
