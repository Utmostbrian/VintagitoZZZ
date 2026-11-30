import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BrowsingNotice } from '@/components/layout/BrowsingNotice';
import { StyleFilter } from './StyleFilter';

// Ocho estilos: el seed trae cinco y el staff puede crear más desde el panel.
const EIGHT_STYLES = ['Vintage', 'Old Money', 'Y2K', 'Grunge', 'Boho', 'Preppy', 'Techwear', 'Western'].map((nombre) => ({
  slug: nombre.toLowerCase().replace(/\s+/g, '-'),
  nombre,
}));
const zIndexOf = (element) => Number(element.className.match(/(?:^|\s)z-(\d+)(?:\s|$)/)?.[1]);

async function openFilter() {
  render(<StyleFilter styles={EIGHT_STYLES} selected={[]} onApply={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  return screen.getByRole('group', { name: 'Estilos' }).parentElement;
}

// jsdom no aplica CSS: estas clases son el contrato; las medidas reales a 320–430 px van en el PR.
describe('StyleFilter (wireframe Filtrar estilos móvil)', () => {
  // Un toque en «Rechazar» a 430 px lo recibía el panel. La caja abre un contexto de apilado propio bajo el del aviso, como
  // los desplegables de contenido del repo (z-20), y dentro el botón queda sobre su panel.
  it('«Filtrar» y su panel quedan bajo el aviso de cookies', async () => {
    render(<BrowsingNotice />);
    const panel = await openFilter();
    const box = panel.parentElement;
    const notice = screen.getByRole('region', { name: 'COOKIES DE NAVEGACIÓN' });
    expect(box).toHaveClass('relative');
    expect(zIndexOf(box)).toBeLessThan(zIndexOf(notice));
    expect(box).toContainElement(screen.getByRole('button', { name: 'Filtrar' }));
  });

  // Cada casilla es la fila entera del panel: la etiqueta llena su ancho y sus 51 px de alto.
  it('cada etiqueta de casilla cubre el ancho y el alto de su fila', async () => {
    const panel = await openFilter();
    expect(panel.className).not.toMatch(/(^|\s)p[lx]-/);
    screen.getAllByRole('checkbox').forEach((checkbox) => expect(checkbox.closest('label')).toHaveClass('flex', 'h-[51px]', 'pl-[51px]'));
  });

  // Con los cinco estilos del seed el panel mide los 583 px del wireframe (88,5 + 6 × 51 + 19,5 + 41 + 22 + 41 + 65); con
  // más estilos crece y «Aplicar» y «Quitar» siguen sobre el fondo negro.
  it('con ocho estilos el panel crece y deja «Aplicar» y «Quitar» dentro del fondo', async () => {
    const panel = await openFilter();
    expect(panel.className).not.toMatch(/(^|\s)h-\[/);
    expect(panel).toHaveClass('pt-[88.5px]', 'pb-[65px]');
    expect(screen.getAllByRole('checkbox')).toHaveLength(EIGHT_STYLES.length + 1);
    ['Aplicar', 'Quitar'].forEach((name) => expect(panel).toContainElement(screen.getByRole('button', { name })));
  });

  // El pseudo-elemento se mide desde dentro del borde de 3 px. Se reparten el hueco de 22 px entre los dos; «Aplicar» toma
  // además los 19,5 px sobre él y «Quitar» los 65 px de relleno bajo él: 71,5 y 117 px del lienzo, 25,6 y 42 px reales a
  // 320, sin pisarse entre sí ni con las casillas.
  it('«Aplicar» y «Quitar» amplían su área táctil a todo el espacio libre que los rodea', async () => {
    await openFilter();
    ['Aplicar', 'Quitar'].forEach((name) =>
      expect(screen.getByRole('button', { name })).toHaveClass(
        'before:absolute',
        'before:-inset-y-[14px]',
        'first:before:-top-[22.5px]',
        'last:before:-bottom-[68px]',
      ),
    );
  });
});
