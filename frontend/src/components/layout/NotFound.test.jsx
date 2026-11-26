import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { NotFound } from './NotFound';

const renderNotFound = () => render(<NotFound />, { wrapper: MemoryRouter });

// Wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA» (1440 × 900), con las tildes del criterio del punto 28.
describe('NotFound', () => {
  it('muestra los textos del wireframe con «ERROR 404» como único título', () => {
    renderNotFound();

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
    expect(screen.getByText(/¡Ups!/)).toHaveTextContent('¡Ups! Parece que la página no funciona');
    expect(screen.getByText('Lamentamos el inconveniente, inténtelo de nuevo más tarde')).toBeInTheDocument();
  });

  it('el único control es el enlace «Volver al inicio» a la tienda, con la caja del SVG (234 × 60) y el radio común de botones', () => {
    renderNotFound();

    const back = screen.getByRole('link', { name: 'Volver al inicio' });
    expect(screen.getAllByRole('link')).toEqual([back]);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(back).toHaveAttribute('href', '/');
    expect(back).toHaveClass('h-[60px]', 'w-[234px]', 'rounded-button', 'text-[30px]!', 'font-bold', 'lg:mt-[66.6px]');
  });

  it('el gato de error es decorativo y desde lg ocupa la caja del SVG (552 × 552 en x = 30, y = 139)', () => {
    const { container } = renderNotFound();

    const cat = container.querySelector('img');
    expect(cat).toHaveAttribute('src', '/assets/mascot/error.webp');
    expect(cat).toHaveAttribute('alt', '');
    expect(cat).toHaveClass('lg:w-[552px]', 'lg:top-[139px]', 'lg:wf-cx-306');
  });
});
