import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NotFound } from './NotFound';

// Wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA» (1440 × 900), con las tildes del criterio del punto 28.
describe('NotFound', () => {
  it('muestra los textos del wireframe con «ERROR 404» como único título', () => {
    render(<NotFound />);

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
    expect(screen.getByText(/¡Ups!/)).toHaveTextContent('¡Ups! Parece que la página no funciona');
    expect(screen.getByText('Lamentamos el inconveniente, inténtelo de nuevo más tarde')).toBeInTheDocument();
  });

  it('no tiene botón ni enlace: el wireframe no los dibuja', () => {
    render(<NotFound />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('el gato de error es decorativo y desde lg ocupa la caja del SVG (552 × 552 en x = 30, y = 139)', () => {
    const { container } = render(<NotFound />);

    const cat = container.querySelector('img');
    expect(cat).toHaveAttribute('src', '/assets/mascot/error.webp');
    expect(cat).toHaveAttribute('alt', '');
    expect(cat).toHaveClass('lg:w-[552px]', 'lg:top-[139px]', 'lg:wf-cx-306');
  });
});
