import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageBanner } from './PageBanner';

describe('PageBanner', () => {
  // Sin foto (colección sin portada) o mientras carga, el título blanco queda sobre el fondo de la sección.
  it.each(['catalog', 'collection'])('variante %s: sin foto el título blanco va sobre fondo negro', (variant) => {
    render(<PageBanner variant={variant} photo={null} title="Colección" titleDetail="Y2K" />);
    const section = screen.getByRole('heading', { level: 1 }).closest('section');
    expect(section).toHaveClass('bg-ink');
    expect(section).not.toHaveClass('bg-paper');
  });

  // Con fotos claras (las camisas de Old Money) el título arriba quedaba bajo 3:1; abajo lo oscurece el degradado.
  it('variante collection: bajo lg el título va al pie del banner y desde lg en la posición del wireframe', () => {
    render(<PageBanner variant="collection" photo={null} title="Colección" titleDetail="Old Money" />);
    const textBox = screen.getByRole('heading', { level: 1 }).parentElement;
    expect(textBox).toHaveClass('absolute', 'bottom-5', 'lg:static', 'lg:pt-[199px]');
  });
});
