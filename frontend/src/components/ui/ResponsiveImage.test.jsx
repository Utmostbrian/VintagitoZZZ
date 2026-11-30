import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResponsiveImage } from './ResponsiveImage';

const renderImage = () => {
  render(<ResponsiveImage source="catalogo/prenda" alt="Chaqueta" width={300} height={400} className="w-full" />);
  return screen.getByRole('img', { name: 'Chaqueta' });
};

describe('ResponsiveImage', () => {
  it('se mantiene transparente mientras descarga y aparece con un fundido al terminar', () => {
    const image = renderImage();
    expect(image).toHaveClass('w-full', 'opacity-0');
    fireEvent.load(image);
    expect(image).not.toHaveClass('opacity-0');
    expect(image).toHaveClass('w-full', 'animate-fade-in');
  });

  it('si la descarga falla deja ver el texto alternativo', () => {
    const image = renderImage();
    fireEvent.error(image);
    expect(image).not.toHaveClass('opacity-0');
  });

  it('avisa al llamador cuando la descarga falla', () => {
    const onError = vi.fn();
    render(<ResponsiveImage source="catalogo/prenda" alt="Chaqueta" width={300} height={400} onError={onError} />);
    fireEvent.error(screen.getByRole('img', { name: 'Chaqueta' }));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('la imagen del primer pantallazo se pinta sin fundido para no retrasar el LCP (RNF-02)', () => {
    render(<ResponsiveImage source="portada/hero" alt="Portada" width={1440} height={600} priority />);
    expect(screen.getByRole('img', { name: 'Portada' })).not.toHaveClass('opacity-0');
  });
});
