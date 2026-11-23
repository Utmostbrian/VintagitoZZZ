import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageBanner } from './PageBanner';

describe('PageBanner', () => {
  // Sin foto (estilo sin tarjeta en portada) o mientras carga, el título blanco queda sobre el fondo de la sección.
  it.each(['catalog', 'collection'])('variante %s: sin foto el título blanco va sobre fondo negro', (variant) => {
    render(<PageBanner variant={variant} photo={null} title="Colección" titleDetail="Y2K" />);
    const section = screen.getByRole('heading', { level: 1 }).closest('section');
    expect(section).toHaveClass('bg-ink');
    expect(section).not.toHaveClass('bg-paper');
  });
});
