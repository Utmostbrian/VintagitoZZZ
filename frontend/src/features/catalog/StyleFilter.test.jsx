import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BrowsingNotice } from '@/components/layout/BrowsingNotice';
import { StyleFilter } from './StyleFilter';

// Ocho estilos: el seed trae cinco y el staff puede crear más desde el panel.
const EIGHT_STYLES = ['Vintage', 'Old Money', 'Y2K', 'Grunge', 'Boho', 'Preppy', 'Techwear', 'Western'].map((nombre) => ({
  slug: nombre.toLowerCase().replace(/\s+/g, '-'),
  nombre,
}));
const zIndexOf = (element) => Number(element.className.match(/(?:^|\s)z-(\d+)(?:\s|$)/)?.[1]);

const filterButton = () => screen.getByRole('button', { name: 'Filtrar' });

async function openFilter({ styles = EIGHT_STYLES, selected = [], onApply = () => {} } = {}) {
  render(<StyleFilter styles={styles} selected={selected} onApply={onApply} />);
  await userEvent.click(filterButton());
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
    screen.getAllByRole('checkbox').forEach((checkbox) => expect(checkbox.closest('label')).toHaveClass('flex', 'min-h-[51px]', 'pl-[51px]'));
  });

  // El staff puede crear estilos de hasta 100 caracteres. En una fila fija de 51 px «Streetwear Japonés Noventas» ocupaba
  // tres líneas sobre las vecinas y un toque en «Noventas» marcaba la fila de abajo: la fila crece con su texto.
  it('una fila con un nombre largo crece con su texto y no pisa a la vecina', async () => {
    const longName = 'Streetwear Japonés Noventas';
    await openFilter({ styles: [...EIGHT_STYLES, { slug: 'streetwear-japones-noventas', nombre: longName }] });
    const row = screen.getByRole('checkbox', { name: longName }).closest('label');
    expect(row.className).not.toMatch(/(^|\s)h-\[/);
    expect(row).toHaveClass('min-h-[51px]');
    expect(screen.getByText(longName)).toHaveClass('min-w-0', 'break-words');
  });

  // Mutación de la re-QA: sin z-10 el panel abierto tapaba «Filtrar» y el toque en el botón no cerraba. El botón va
  // posicionado (tap-area) y sobre el panel, que no declara z-index propio.
  it('con el panel abierto «Filtrar» queda encima y un toque en él lo cierra', async () => {
    const panel = await openFilter();
    expect(filterButton()).toHaveClass('tap-area');
    expect(zIndexOf(filterButton())).toBeGreaterThan(zIndexOf(panel) || 0);
    expect(filterButton().className).not.toMatch(/pointer-events-none/);
    await userEvent.click(filterButton());
    expect(filterButton()).toHaveAttribute('aria-expanded', 'false');
  });

  // Como Escape: al cerrar con «Aplicar» o «Quitar» el foco vuelve a «Filtrar» y no cae en <body>.
  it.each(['Aplicar', 'Quitar'])('«%s» devuelve el foco a «Filtrar»', async (name) => {
    await openFilter({ selected: ['vintage'] });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Y2K' }));
    await userEvent.click(screen.getByRole('button', { name }));
    expect(filterButton()).toHaveFocus();
  });

  // Como «Categorías»: repetir la selección vigente no avisa, para no duplicar la entrada del historial ni recargar la
  // primera página por un cambio de orden.
  it.each([
    ['«Aplicar» sin cambios', ['vintage'], [], 'Aplicar'],
    ['«Quitar» sin filtro', [], [], 'Quitar'],
    ['«Aplicar» tras desmarcar y volver a marcar', ['vintage', 'y2k'], ['Vintage', 'Vintage'], 'Aplicar'],
  ])('%s cierra sin avisar del cambio', async (_case, selected, clicks, button) => {
    const onApply = vi.fn();
    await openFilter({ selected, onApply });
    for (const name of clicks) await userEvent.click(screen.getByRole('checkbox', { name }));
    await userEvent.click(screen.getByRole('button', { name: button }));
    expect(onApply).not.toHaveBeenCalled();
    expect(filterButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('«Aplicar» con otra selección avisa con los estilos marcados', async () => {
    const onApply = vi.fn();
    await openFilter({ selected: ['vintage'], onApply });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Y2K' }));
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(onApply).toHaveBeenCalledWith(['vintage', 'y2k']);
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
