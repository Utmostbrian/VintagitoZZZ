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
    expect(textBox).toHaveClass('absolute', 'lg:static', 'lg:pt-[199px]');
  });

  // En f3f8e1a el sm:px-8 dejaba 32 px a la derecha del texto también desde lg; un nombre largo corta en el mismo punto.
  it('variante collection: desde lg el texto conserva el relleno derecho de 32 px', () => {
    render(<PageBanner variant="collection" photo={null} title="Colección" titleDetail="Old Money" />);
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('lg:pl-[35px]', 'lg:pr-8');
  });

  it('variante catalog: bajo lg guarda las medidas del wireframe móvil y el gato no abre scroll lateral', () => {
    render(<PageBanner variant="catalog" photo={null} title="Catálogo" subtitle="El estilo que buscas" />);
    const title = screen.getByRole('heading', { level: 1 });
    const section = title.closest('section');
    expect(section).toHaveClass('h-[434px]', 'border-t-[7px]', 'border-b-4', 'max-lg:overflow-x-clip', 'lg:h-[445px]');
    expect(title).toHaveClass('text-[70px]', 'lg:text-[100px]');
    expect(screen.getByText('El estilo que buscas')).toHaveClass('text-[30px]', 'lg:text-[45px]');
    expect(section.lastElementChild).toHaveClass('size-[476px]', 'left-[434px]');
    expect(section.outerHTML).not.toMatch(/\bsm:/);
  });

  it('variante collection: bajo lg guarda las medidas del wireframe móvil', () => {
    render(<PageBanner variant="collection" photo={null} title="Colección" titleDetail="Old Money" />);
    const title = screen.getByRole('heading', { level: 1 });
    const section = title.closest('section');
    expect(section).toHaveClass('mt-[32px]', 'h-[296px]', 'rounded-[3px]', 'mx-[23px]', 'lg:h-[446px]');
    expect(title).toHaveClass('text-[60px]', 'lg:text-[90px]');
    expect(screen.getByText('Old Money')).toHaveClass('text-[50px]', 'lg:text-[75px]');
    expect(section.lastElementChild).toHaveClass('h-[293.35px]', 'w-[363.7px]');
    expect(section.outerHTML).not.toMatch(/\bsm:/);
  });
});
