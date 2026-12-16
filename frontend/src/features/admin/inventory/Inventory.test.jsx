import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { MISSING_PHOTO_MESSAGE } from '@/lib/imageUpload';
import { formatPrice } from '@/lib/money';
import { db } from '@/mocks/db';
import { apiPath, effectiveStock } from '@/mocks/http';
import { server } from '@/mocks/server';
import { login, logout } from '@/services/authService';
import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { contrastRatio } from '@/test/contrast';
import { addPhoto, photo } from '@/test/productPhotos';
import { expectWireframePlacement } from '@/test/wireframeDialog';
import AdminRoutes from '../AdminRoutes';
import { RequireRole } from '../shell/RequireRole';
import Inventory from './Inventory';
import { PAGE_SIZE } from './useProductPages';

const ADMIN_EMAIL = 'admin@vintagitozzz.test';
const CURATOR_EMAIL = 'curador@vintagitozzz.test';

/** `insidePanel` monta la pantalla en las rutas reales del panel, con el lienzo de AdminLayout. */
async function mountInventory({ email = ADMIN_EMAIL, path = '/admin/inventario', insidePanel = false, aside = null } = {}) {
  await login({ email, password: env.mockAdminPassword });
  const page = insidePanel ? (
    <Routes>
      <Route path="/admin/*" element={<AdminRoutes />} />
    </Routes>
  ) : (
    <RequireRole>
      <Inventory />
    </RequireRole>
  );
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        {aside}
        {page}
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function renderInventory(options) {
  await mountInventory(options);
  return within(await screen.findByRole('table', { name: 'Productos' }));
}

/** Los desplegables negros del wireframe: se abren con su botón y se elige una opción. */
async function pick(user, scope, dropdown, option) {
  await user.click(scope.getByRole('button', { name: dropdown }));
  await user.click(scope.getByRole('radio', { name: option }));
}

const openAddForm = async (user) => {
  await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
  return within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
};

const productRows = (table) => table.getAllByRole('row').slice(1);
const unsold = () => db.products.filter((product) => effectiveStock(product) !== 'vendida');
/** Clases que achican el control desde lg también con puntero táctil (RNF-04: 44 px). */
const coarsePointerShrinks = (control) => [...control.classList].filter((name) => /^lg:(min-)?h-/.test(name));
const WCAG_AA_NORMAL = 4.5;
const WCAG_AA_LARGE = 3;

afterEach(() => logout());

describe('Inventario: resumen (P-10, RF-16)', () => {
  it('muestra totales, disponibles, agotados y el valor del inventario que entrega el API', async () => {
    await renderInventory();
    const summary = within(screen.getByRole('region', { name: 'Resumen del inventario' }));
    const totals = within(summary.getByLabelText('Totales'));
    const sold = db.products.length - unsold().length;
    expect(totals.getByText('Total productos').nextSibling).toHaveTextContent(String(db.products.length));
    expect(totals.getByText('Agotados').nextSibling).toHaveTextContent(String(sold));
    // Intl separa símbolo y monto con un espacio duro; Testing Library normaliza el DOM a espacio simple.
    const value = formatPrice(unsold().reduce((sum, product) => sum + product.precio, 0)).replace(/\s/g, ' ');
    expect(summary.getByText(value)).toBeInTheDocument();
  });

  it('la dona solo distingue disponibles y agotados, como el wireframe: las reservadas cuentan como disponibles', async () => {
    await renderInventory();
    const summary = within(screen.getByRole('region', { name: 'Resumen del inventario' }));
    const totals = within(summary.getByLabelText('Totales'));
    expect(db.products.some((product) => effectiveStock(product) === 'reservada')).toBe(true);
    expect(summary.queryByText('Reservadas')).toBeNull();
    expect(summary.getAllByRole('listitem').map((item) => item.querySelector('[data-legend-name]').textContent)).toEqual(['Disponibles', 'Agotados']);
    expect(totals.getByText('Disponibles').nextSibling).toHaveTextContent(String(unsold().length));
    expect(summary.getByText('Disponibles', { selector: 'p > span' }).nextSibling).toHaveTextContent(String(unsold().length));
  });

  it('la dona usa la lógica de Finanzas con los anillos de «04 · Inventario»: remate redondo y el gris más delgado debajo', async () => {
    await renderInventory();
    const region = screen.getByRole('region', { name: 'Resumen del inventario' });
    const arcs = [...region.querySelectorAll('svg circle')];
    expect(region.querySelector('svg')).toHaveAttribute('viewBox', '0 0 282 282');
    expect(arcs.map((arc) => [arc.dataset.segment, arc.getAttribute('r'), arc.getAttribute('stroke-width')])).toEqual([
      ['agotados', '126.3', '28.3'],
      ['disponibles', '122.2', '37.6'],
    ]);
    arcs.forEach((arc) => expect(arc).toHaveAttribute('stroke-linecap', 'round'));
  });

  it('bajo lg la columna del resumen no crece con su contenido: a 320 px no empuja la página hacia los lados', async () => {
    await renderInventory();
    expect(screen.getByRole('region', { name: 'Resumen del inventario' })).toHaveClass('grid-cols-1');
  });

  it('los textos grises del resumen y del encabezado cumplen contraste AA sobre el lienzo del panel', async () => {
    await renderInventory({ insidePanel: true });
    const summary = within(screen.getByRole('region', { name: 'Resumen del inventario' }));
    const texts = [
      screen.getByText(/Gestiona tus productos/),
      ...summary.getAllByText('Disponibles'),
      ...summary.getAllByText('Agotados'),
      summary.getByText('Total productos'),
    ];
    texts.forEach((text) => expect(contrastRatio(text)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL));
  });
});

describe('Inventario: solo lo que dibuja el wireframe P-10', () => {
  it('mientras carga muestra una línea de texto, sin bloques grises de carga', async () => {
    await mountInventory();
    expect(await screen.findByText('Cargando inventario…')).toHaveAttribute('role', 'status');
    expect(document.querySelector('.animate-pulse')).toBeNull();
    await screen.findByRole('region', { name: 'Resumen del inventario' });
    expect(screen.queryByText('Cargando inventario…')).not.toBeInTheDocument();
  });

  it('si falla la carga de prendas deja solo el aviso de error, sin la línea de carga', async () => {
    server.use(
      http.get('*/api/admin/productos', () =>
        HttpResponse.json({ error: { codigo: 'SERVICIO_NO_DISPONIBLE', mensaje: 'Servicio no disponible' } }, { status: 503 }),
      ),
    );
    await mountInventory();
    expect(await screen.findByText(/No se pudo cargar el inventario/)).toBeInTheDocument();
    expect(screen.queryByText('Cargando inventario…')).not.toBeInTheDocument();
  });

  it('no muestra predicción de demanda ni el gestor de estilos, colecciones y tipos', async () => {
    await renderInventory();
    expect(screen.queryByRole('region', { name: /Predicción/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Estilos, colecciones y tipos' })).not.toBeInTheDocument();
  });
});

describe('Inventario: tabla de productos', () => {
  it('lee ?q= del buscador de la barra superior y busca por SKU', async () => {
    const target = db.products[4];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    expect(productRows(table)[0]).toHaveTextContent(target.titulo);
    expect(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' })).toHaveValue(target.sku);
  });

  it('desde lg la tabla usa las letras del SVG de 04 Inventario: título 16, celdas 12 y cabecera 10 px', async () => {
    const table = await renderInventory();
    await waitFor(() => expect(productRows(table).length).toBeGreaterThan(0));
    const cells = within(productRows(table)[0]).getAllByRole('cell');
    expect(screen.getByRole('heading', { name: 'Productos' })).toHaveClass('text-base');
    expect(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' })).toHaveClass('lg:text-xs');
    expect(screen.getByRole('button', { name: '+ Añadir producto' })).toHaveClass('lg:text-xs');
    expect(screen.getByRole('table', { name: 'Productos' })).toHaveClass('lg:text-xs');
    expect(screen.getByRole('columnheader', { name: 'Producto' }).closest('thead')).toHaveClass('lg:text-[10px]');
    expect(cells[1]).toHaveClass('text-ink');
    expect(cells.at(-2).querySelector('span')).toHaveClass('text-xs');
  });

  it('conserva el foco en el buscador al buscar con Enter', async () => {
    const user = userEvent.setup();
    const target = db.products[4];
    const table = await renderInventory();
    await user.type(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' }), `${target.sku}{Enter}`);
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    expect(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' })).toHaveFocus();
  });

  it('toma el ?q= nuevo cuando otra parte del panel lo cambia con la tabla abierta', async () => {
    const user = userEvent.setup();
    const target = db.products[4];
    const table = await renderInventory({ aside: <Link to={`/admin/inventario?q=${target.sku}`}>Buscar desde fuera</Link> });
    await user.type(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' }), 'borrador sin enviar');
    await user.click(screen.getByRole('link', { name: 'Buscar desde fuera' }));
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    expect(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' })).toHaveValue(target.sku);
  });

  it('el texto de ayuda del buscador cumple contraste AA sobre su fondo', async () => {
    await renderInventory();
    const search = screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' });
    expect(contrastRatio(search, { textPrefix: 'placeholder:text' })).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  it('filtra por categoría', async () => {
    const user = userEvent.setup();
    const table = await renderInventory();
    const type = db.types.find((item) => item.slug === 'pantalones');
    await user.click(screen.getByRole('button', { name: /Categoría/ }));
    await user.click(screen.getByRole('checkbox', { name: type.nombre }));
    await waitFor(() => productRows(table).forEach((row) => expect(row).toHaveTextContent(type.nombre)));
  });

  it('pagina por cursor sin repetir prendas', async () => {
    const user = userEvent.setup();
    const table = await renderInventory();
    const firstPage = productRows(table).map((row) => row.textContent);
    await user.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(await screen.findByText(`Mostrando 7–12 de ${db.products.length} productos`)).toBeInTheDocument();
    await waitFor(() => expect(productRows(table)[0].textContent).not.toBe(firstPage[0]));
    expect(productRows(table).some((row) => firstPage.includes(row.textContent))).toBe(false);
    await user.click(screen.getByRole('button', { name: /Anterior/ }));
    await waitFor(() => expect(productRows(table)[0].textContent).toBe(firstPage[0]));
  });

  it('al volver a un filtro anterior empieza otra vez en la primera página', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(await screen.findByText(`Mostrando 7–12 de ${db.products.length} productos`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Categoría/ }));
    await user.click(screen.getByRole('checkbox', { name: db.types.find((item) => item.slug === 'pantalones').nombre }));
    await user.click(screen.getByRole('checkbox', { name: 'Todo' }));
    expect(await screen.findByText(`Mostrando 1–6 de ${db.products.length} productos`)).toBeInTheDocument();
  });

  it('las opciones del desplegable solo bajan de 44 px con puntero fino', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: /Categoría/ }));
    const option = screen.getByRole('checkbox', { name: 'Todo' }).closest('label');
    expect(option).toHaveClass('min-h-11', 'lg:pointer-fine:min-h-7');
    expect(option).not.toHaveClass('lg:min-h-7');
  });

  it('búsqueda, filtro y «+ Añadir producto» solo bajan de 44 px con puntero fino', async () => {
    await renderInventory();
    [screen.getByRole('search'), screen.getByRole('button', { name: /Categoría/ }), screen.getByRole('button', { name: '+ Añadir producto' })].forEach(
      (control) => {
        expect(control).toHaveClass('min-h-11');
        expect(coarsePointerShrinks(control)).toEqual([]);
      },
    );
  });

  it('el diálogo de borrado abre con el foco en «Cancelar»: repetir Enter no borra la prenda', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    table.getByRole('button', { name: `Eliminar ${target.titulo}` }).focus();
    await user.keyboard('{Enter}');
    const dialog = within(screen.getByRole('dialog', { name: '¿Eliminar producto?' }));
    expect(dialog.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(db.products).toContain(target);
  });

  // Bordes de cada ventana en su SVG: «04 · Inventario _ Eliminar producto», «_ Añadir_editar_producto» y «_ Añadir colección».
  it('desde lg la tabla de productos y el resumen reparten el ancho en las proporciones del wireframe', async () => {
    const table = await renderInventory({ email: CURATOR_EMAIL });
    const widths = table.getAllByRole('columnheader').map((header) => header.className.match(/lg:w-\[\S+\]/)?.[0]);
    expect(widths).toEqual([
      'lg:w-[calc(364/1112*100%)]',
      'lg:w-[calc(174/1112*100%)]',
      'lg:w-[calc(176/1112*100%)]',
      'lg:w-[calc(136/1112*100%)]',
      'lg:w-[calc(134.5/1112*100%)]',
      'lg:w-[calc(127.5/1112*100%)]',
    ]);
    const summary = within(screen.getByRole('region', { name: 'Resumen del inventario' }));
    expect(summary.getByText('Disponibles', { selector: 'p > span' }).closest('p').parentElement).toHaveClass('lg:left-[calc(129/1152*100%)]', 'lg:w-[282px]');
    const legend = summary.getByRole('list');
    expect(legend).toHaveClass('lg:left-[calc(111/1152*100%)]', 'lg:w-[calc(327/1152*100%)]');
    expect(legend.firstElementChild).toHaveClass('lg:grid-cols-[27px_187fr_90fr_auto]');
    expect(summary.getByText('Valor del inventario').parentElement.parentElement).toHaveClass(
      'lg:left-[calc(625/1152*100%)]',
      'lg:w-[calc(433/1152*100%)]',
    );
    expect(summary.getByLabelText('Totales')).toHaveClass('lg:left-[calc(590/1152*100%)]', 'lg:w-[calc(464/1152*100%)]', 'lg:grid-cols-[179fr_149fr_136fr]');
    const valueLabel = summary.getByText('Valor del inventario');
    expect(valueLabel.parentElement.previousElementSibling.style.maskImage).toBe('url(/assets/icons/coins-summary.svg)');
    expect(valueLabel).toHaveClass('text-[16.5px]', 'leading-none', 'text-muted');
    expect(valueLabel.nextElementSibling).toHaveClass('lg:mt-[12.5px]', 'lg:text-[65px]', 'font-semibold', 'text-ink');
    const totals = within(summary.getByLabelText('Totales'));
    expect(totals.getByText('Total productos')).toHaveClass('lg:pt-[5px]', 'lg:text-[14.5px]', 'text-strong');
    expect(totals.getByText('Total productos').nextElementSibling).toHaveClass('lg:mt-[7.5px]');
  });

  it('desde lg cada diálogo de Inventario se ancla a los bordes que le da su SVG y se estira con la ventana', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${target.titulo}` }));
    expectWireframePlacement(screen.getByRole('dialog', { name: '¿Eliminar producto?' }), { left: 586, right: 363, height: 247 });
    await user.keyboard('{Escape}');

    const form = await openAddForm(user);
    expect(screen.getByRole('dialog', { name: 'Añadir prenda' }).querySelector('form')).toHaveClass('lg:grid-cols-[378fr_338fr]');
    // Al estirarse a lo ancho, la foto conserva el alto del SVG para que la ventana no crezca más que el dibujo.
    expect(screen.getByRole('dialog', { name: 'Añadir prenda' }).querySelector('.aspect-\\[378\\/491\\]')).toHaveClass('lg:aspect-auto', 'lg:h-[491px]');
    expectWireframePlacement(screen.getByRole('dialog', { name: 'Añadir prenda' }), { left: 394, right: 197, height: 780 });
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    // El rect del SVG de Inventario (358/159) y el de Mi página (367/150) dan el mismo margen al centrarse: comparten marco.
    expectWireframePlacement(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }), {
      left: 367,
      right: 150,
      height: 406,
    });
    expect(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }).querySelector('.h-38\\.75')).toBeInTheDocument();
  });

  it('tras borrar una prenda el foco pasa al título «Productos» en vez de perderse en la página', async () => {
    const user = userEvent.setup();
    const ordered = new Set(db.orders.flatMap((order) => order.items.map((item) => item.product_id)));
    const target = db.products.find((product) => !ordered.has(product._id));
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${target.titulo}` }));
    await user.click(within(screen.getByRole('dialog', { name: '¿Eliminar producto?' })).getByRole('button', { name: 'Eliminar' }));
    expect(await table.findByText('No hay prendas que coincidan con la búsqueda.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Productos' })).toHaveFocus();
  });

  it('vuelve a la página anterior al borrar la única prenda de la última página', async () => {
    const user = userEvent.setup();
    const ordered = new Set(db.orders.flatMap((order) => order.items.map((item) => item.product_id)));
    const deletable = db.products.filter((product) => !ordered.has(product._id)).slice(0, PAGE_SIZE + 1);
    db.products.splice(0, db.products.length, ...deletable);
    const table = await renderInventory();
    await user.click(screen.getByRole('button', { name: 'Página 2' }));
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${deletable.at(-1).titulo}` }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Eliminar producto?' }));
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText(`Mostrando 1–${PAGE_SIZE} de ${PAGE_SIZE} productos`)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/eliminada/)).not.toBeInTheDocument();
    expect(productRows(table)).toHaveLength(PAGE_SIZE);
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  });

  it('los encabezados de la tabla cumplen contraste AA sobre su fondo', async () => {
    const table = await renderInventory();
    table.getAllByRole('columnheader').forEach((header) => expect(contrastRatio(header)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL));
  });

  it('si el API rechaza el borrado, lo dice en una línea dentro del diálogo y lo deja abierto', async () => {
    const user = userEvent.setup();
    const ordered = db.products.find((product) => product._id === db.orders[0].items[0].product_id);
    const table = await renderInventory({ path: `/admin/inventario?q=${ordered.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${ordered.titulo}` }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Eliminar producto?' }));
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent(/está en un pedido/);
    expect(dialog.getByRole('button', { name: 'Eliminar' })).toBeEnabled();
  });

  it('el diálogo de borrado lleva solo el título, el aviso y los dos botones del wireframe', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${target.titulo}` }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar producto?' });
    expect(within(dialog).queryByText(target.sku, { exact: false })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });
});

describe('Inventario: alta y edición de prendas (RF-16, RF-17)', () => {
  it('crea una prenda publicada sin aviso flotante', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Chompa sintética');
    await pick(user, form, 'Categoría', db.types[2].nombre);
    await pick(user, form, 'Colección', db.collections[0].nombre);
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '150');
    await addPhoto(user, form);
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products.at(-1).titulo).toBe('Chompa sintética'));
    expect(db.products.at(-1)).toMatchObject({ tipo_id: db.types[2]._id, coleccion_id: db.collections[0]._id, estado_publicacion: 'publicada' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/guardada/)).not.toBeInTheDocument();
  });

  it('no envía una prenda nueva sin fotos: pide una foto en una línea y deja el formulario abierto', async () => {
    let posted = false;
    server.use(
      http.post('*/api/admin/productos', () => {
        posted = true;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Chompa sin foto');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    expect(await form.findByRole('alert')).toHaveTextContent(MISSING_PHOTO_MESSAGE);
    expect(posted).toBe(false);
    expect(screen.getByRole('dialog', { name: 'Añadir prenda' })).toBeInTheDocument();
  });

  it('el formulario trae los campos del wireframe más el precio de compra del admin: sin publicación ni destacado', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    expect(form.getByRole('spinbutton', { name: 'Precio de venta' })).toBeInTheDocument();
    expect(form.getByRole('spinbutton', { name: 'Precio de compra' })).toBeInTheDocument();
    expect(form.queryByRole('combobox', { name: 'Publicación' })).not.toBeInTheDocument();
    expect(form.queryByRole('checkbox', { name: /Destacar/ })).not.toBeInTheDocument();
  });

  it('elegir una opción del desplegable la marca y cierra la lista', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    const collection = db.collections[1];
    await pick(user, form, 'Colección', collection.nombre);
    expect(form.queryByRole('radio', { name: collection.nombre })).not.toBeInTheDocument();
    await user.click(form.getByRole('button', { name: 'Colección' }));
    expect(form.getByRole('radio', { name: collection.nombre })).toBeChecked();
    await user.keyboard('{Escape}');
    expect(form.queryByRole('radio', { name: collection.nombre })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Añadir prenda' })).toBeInTheDocument();
  });

  it('muestra el error del API sin cerrar el formulario', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const form = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    await addPhoto(user, form);
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    expect(await form.findByRole('alert')).toHaveTextContent('El nombre es obligatorio');
  });

  it('con las taxonomías pobladas del Core API, la fila nombra categoría y colección y editar reenvía sus ids sin 422', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const typeName = db.types.find((type) => type._id === target.tipo_id).nombre;
    const collectionName = db.collections.find((collection) => collection._id === target.coleccion_id).nombre;
    let sent;
    server.use(
      http.patch(apiPath('/api/admin/productos/:id'), async ({ request }) => {
        sent = await request.clone().json();
      }),
    );
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    const cells = within(productRows(table)[0]).getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells.slice(1, 3)).toEqual([typeName, collectionName]);

    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '1');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent).toMatchObject({ tipo_id: target.tipo_id, coleccion_id: target.coleccion_id });
  });

  it('edita el precio de una prenda existente', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    const price = form.getByRole('spinbutton', { name: 'Precio de venta' });
    await user.clear(price);
    await user.type(price, '999');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products[1].precio).toBe(999));
  });

  it('editar sin cambiar el precio de compra conserva el costo, la publicación y el destacado que ya tenía la prenda', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    Object.assign(target, { costo: 40, estado_publicacion: 'borrador', destacado: { desde: '2099-01-01T00:00:00.000Z', hasta: '2099-02-01T00:00:00.000Z' } });
    const before = { costo: target.costo, estado_publicacion: target.estado_publicacion, destacado: target.destacado };
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '1');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.products[1]).toMatchObject(before);
  });

  it('el admin carga el precio de compra al crear la prenda', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Chaleco sintético');
    await pick(user, form, 'Categoría', db.types[0].nombre);
    await pick(user, form, 'Colección', db.collections[0].nombre);
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '150');
    await user.type(form.getByRole('spinbutton', { name: 'Precio de compra' }), '35');
    await addPhoto(user, form);
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products.at(-1)).toMatchObject({ titulo: 'Chaleco sintético', precio: 150, costo: 35 }));
  });

  it('el admin ve el precio de compra al editar y vaciarlo deja la prenda sin costo', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    target.costo = 35;
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await user.click(await table.findByRole('button', { name: `Editar ${target.titulo}` }));
    const edit = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    const cost = edit.getByRole('spinbutton', { name: 'Precio de compra' });
    expect(cost).toHaveValue(35);
    await user.clear(cost);
    await user.click(edit.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products[1].costo).toBeNull());
  });

  it('quita la foto principal y elige otra foto como portada', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    target.imagenes = ['products/portada', 'products/segunda', 'products/tercera'];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    await user.click(form.getByRole('button', { name: 'Usar foto 3 como portada' }));
    await user.click(form.getByRole('button', { name: 'Quitar foto 2' }));
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products[1].imagenes).toEqual(['products/tercera', 'products/segunda']));
  });

  it('no deja guardar una prenda publicada al quitarle la única foto', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    Object.assign(target, { estado_publicacion: 'publicada', imagenes: ['products/unica'] });
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    await user.click(form.getByRole('button', { name: 'Quitar foto 1' }));
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    expect(await form.findByRole('alert')).toHaveTextContent(MISSING_PHOTO_MESSAGE);
    expect(db.products[1].imagenes).toEqual(['products/unica']);
  });

  it('una prenda en borrador puede quedarse sin fotos', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    Object.assign(target, { estado_publicacion: 'borrador', imagenes: ['products/unica'] });
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    await user.click(form.getByRole('button', { name: 'Quitar foto 1' }));
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products[1].imagenes).toEqual([]));
  });

  it('el rótulo «Nombre de la prenda» se lee con contraste de texto grande', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const name = within(screen.getByRole('dialog', { name: 'Añadir prenda' })).getByRole('textbox', { name: 'Nombre de la prenda' });
    expect(contrastRatio(name, { textPrefix: 'placeholder:text' })).toBeGreaterThanOrEqual(WCAG_AA_LARGE);
  });

  it('rechaza en el navegador fotos de otro tipo o sobre el tope', async () => {
    const user = userEvent.setup({ applyAccept: false });
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const form = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    const big = new File([new Uint8Array(env.uploadMaxMb * 1024 * 1024 + 1)], 'grande.jpg', { type: 'image/jpeg' });
    await user.upload(form.getByLabelText('Subir imágenes'), big);
    expect(await form.findByRole('alert')).toHaveTextContent(`${env.uploadMaxMb} MB`);
    await user.upload(form.getByLabelText('Subir imágenes'), new File(['gif'], 'foto.gif', { type: 'image/gif' }));
    expect(await form.findByRole('alert')).toHaveTextContent('JPEG, PNG o WebP');
  });

  it('si una foto falla al subir, conserva las ya subidas y nombra la que falló', async () => {
    let uploads = 0;
    server.use(
      http.post('*/api/admin/productos/imagenes', () => {
        uploads += 1;
        if (uploads === 2) return HttpResponse.json({ error: { codigo: 'SERVICIO_NO_DISPONIBLE', mensaje: 'Servicio no disponible' } }, { status: 503 });
        return HttpResponse.json({ public_id: `products/foto-${uploads}` }, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.upload(form.getByLabelText('Subir imágenes'), [photo('primera.jpg'), photo('segunda.jpg'), photo('tercera.jpg')]);
    expect(await form.findByRole('alert')).toHaveTextContent('«segunda.jpg»: Servicio no disponible');
    expect(form.getByRole('button', { name: 'Quitar foto 1' })).toBeInTheDocument();
    await user.upload(form.getByLabelText('Subir imágenes'), [photo('segunda.jpg'), photo('tercera.jpg')]);
    expect(await form.findByRole('button', { name: 'Quitar foto 3' })).toBeInTheDocument();
    expect(uploads).toBe(4);
  });

  it('los controles del formulario y de la colección solo bajan de 44 px con puntero fino', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    const formControls = [form.getByRole('button', { name: 'Categoría' }), form.getByRole('button', { name: '+ Añadir colección' })];
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    [...formControls, modal.getByRole('button', { name: 'Guardar' }), modal.getByRole('button', { name: 'Cancelar' })].forEach((control) => {
      expect(control.className).toMatch(/(^| )min-h-1[12]( |$)/);
      expect(coarsePointerShrinks(control)).toEqual([]);
    });
  });

  it('crea una colección desde «+ Añadir colección» con su estilo homónimo y la deja elegida', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    await user.click(screen.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    expect(modal.queryByRole('combobox')).not.toBeInTheDocument();
    expect(modal.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), 'Gorras');
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    const form = within(await screen.findByRole('dialog', { name: 'Añadir prenda' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar presentación de la colección' })).not.toBeInTheDocument());
    const createdStyle = db.styles.find((style) => style.nombre === 'Gorras');
    expect(db.collections.at(-1)).toMatchObject({ nombre: 'Gorras', estilo_id: createdStyle._id });
    await user.click(form.getByRole('button', { name: 'Colección' }));
    expect(await form.findByRole('radio', { name: 'Gorras' })).toBeChecked();
  });

  it('una colección nueva reutiliza el estilo que ya tiene su nombre', async () => {
    const user = userEvent.setup();
    const existingStyle = { _id: 'sty-gorras', nombre: 'Gorras', slug: 'gorras', activo: true };
    db.styles.push(existingStyle);
    const styleCount = db.styles.length;
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    await user.click(screen.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), existingStyle.nombre.toUpperCase());
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar presentación de la colección' })).not.toBeInTheDocument());
    expect(db.styles).toHaveLength(styleCount);
    expect(db.collections.at(-1).estilo_id).toBe(existingStyle._id);
  });

  it('si falla el alta de la colección, el reintento reutiliza el estilo ya creado', async () => {
    server.use(
      http.post('*/api/admin/colecciones', () =>
        HttpResponse.json({ error: { codigo: 'SERVICIO_NO_DISPONIBLE', mensaje: 'Servicio no disponible' } }, { status: 503 }),
        { once: true },
      ),
    );
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    await user.click(screen.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), 'Gorras');
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    expect(await modal.findByRole('alert')).toHaveTextContent('Servicio no disponible');
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar presentación de la colección' })).not.toBeInTheDocument());
    const gorrasStyles = db.styles.filter((style) => style.nombre === 'Gorras');
    expect(gorrasStyles).toHaveLength(1);
    expect(db.collections.at(-1)).toMatchObject({ nombre: 'Gorras', estilo_id: gorrasStyles[0]._id });
  });

  it('conserva el formulario abierto y su borrador si falla la recarga de categorías', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const draftName = 'Chaqueta en borrador';
    await user.type(within(screen.getByRole('dialog', { name: 'Añadir prenda' })).getByRole('textbox', { name: 'Nombre de la prenda' }), draftName);
    await user.click(screen.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), 'Gorras');
    server.use(
      http.get('*/api/admin/tipos', () =>
        HttpResponse.json({ error: { codigo: 'SERVICIO_NO_DISPONIBLE', mensaje: 'Servicio no disponible' } }, { status: 503 }),
      ),
    );
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText(/No se pudieron cargar las categorías/)).toBeInTheDocument();
    const form = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    expect(form.getByRole('textbox', { name: 'Nombre de la prenda' })).toHaveValue(draftName);
    expect(screen.getByRole('table', { name: 'Productos', hidden: true })).toBeInTheDocument();
  });
});

describe('Inventario: medidas de los SVG de Elegir colección y Añadir colección', () => {
  it('la fila superior del formulario lleva Colección junto a + Añadir colección, a 20 px, y Categoría baja al hueco libre', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    const topRow = form.getByRole('button', { name: '+ Añadir colección' }).parentElement;
    expect(topRow).toHaveClass('gap-x-5');
    expect(within(topRow).getByRole('button', { name: 'Colección' })).toBeInTheDocument();
    expect(within(topRow).queryByRole('button', { name: 'Categoría' })).not.toBeInTheDocument();
    expect(form.getByRole('button', { name: 'Categoría' })).toBeInTheDocument();
  });

  it('«Editar presentación de la colección» titula con su encabezado visible en Coolvetica negra, sin repetirlo', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    const title = dialog.getByRole('heading', { name: 'Editar presentación de la colección' });
    expect(title).toHaveClass('font-heading', 'text-[1.875rem]', 'sm:pb-0.75');
    expect(title).not.toHaveClass('sr-only');
    expect(title.parentElement).toHaveClass('text-ink');
    expect(dialog.getAllByText('Editar presentación de la colección')).toHaveLength(1);
  });

  it('«Añadir colección» comparte con Mi página bajada, campo y botones, con los pesos del SVG de Inventario', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    expect(dialog.getByText('Personaliza la imagen y el nombre de esta colección')).toHaveClass('font-medium');
    expect(dialog.getByText('Imagen de tarjeta (página principal)')).toHaveClass('font-semibold');
    expect(dialog.getByText('Nombre de visualización')).toHaveClass('font-semibold');
    const name = dialog.getByRole('textbox', { name: 'Nombre de visualización' });
    expect(name).toHaveClass('text-2xl', 'font-semibold', 'border-field-border');
    expect(name.closest('form')).toHaveClass('sm:pr-9', 'sm:pl-7.5');
    expect(dialog.getByRole('button', { name: 'Guardar' })).toHaveClass('w-34.5');
  });

  it('«Productos» y los íconos de cada fila toman el gris y el tamaño de 15 px del SVG de Inventario', async () => {
    await renderInventory();
    const table = await screen.findByRole('table', { name: 'Productos' });
    expect(screen.getByRole('heading', { name: 'Productos' })).toHaveClass('text-strong');
    const [editButton] = within(table).getAllByRole('button', { name: /^Editar / });
    const [deleteButton] = within(table).getAllByRole('button', { name: /^Eliminar / });
    for (const button of [editButton, deleteButton]) {
      expect(button).toHaveClass('size-11');
      expect(button.firstElementChild).toHaveClass('size-[15px]', 'text-muted', 'lg:translate-y-[2.5px]');
    }
  });

  it('la lista de «Colección» se abre pegada bajo su botón, como en el SVG de Elegir colección de la prenda', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.click(form.getByRole('button', { name: 'Colección' }));
    const list = form.getByRole('group', { name: 'Colección de la prenda' });
    expect(list).toHaveClass('top-full');
    expect(list).not.toHaveClass('top-[34px]');
  });

  it('la franja de la foto de la prenda cubre el recuadro gris con el degradado del SVG: transparente hasta 61 % y negro a 95 %', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    const caption = form.getByText('Subir imágenes');
    expect(caption).toHaveClass('inset-0', 'bg-linear-to-b', 'from-transparent', 'from-61%', 'to-ink', 'to-95%');
    expect(caption.parentElement).toHaveClass('bg-field');
  });

  it('la portada de «Añadir colección» no lleva fondo gris y su degradado va de 21 % a negro 88 % en 89 %', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const form = await openAddForm(user);
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    const caption = dialog.getByText('Subir imagen');
    expect(caption).toHaveClass('inset-0', 'bg-linear-to-b', 'from-transparent', 'from-21%', 'to-ink/88', 'to-89%');
    expect(caption.parentElement).not.toHaveClass('bg-field');
  });
});

describe('Inventario: precio de compra y ganancia bruta (TRD §5)', () => {
  it('el admin ve precio de venta, de compra y la ganancia bruta que calcula el API, y «—» si falta el costo', async () => {
    const [withCost, withoutCost] = db.products;
    Object.assign(withCost, { precio: 120, costo: 45 });
    Object.assign(withoutCost, { costo: null });
    const table = await renderInventory();
    const headers = table.getAllByRole('columnheader').map((header) => header.textContent);
    expect(headers).toEqual(['Producto', 'Categoría', 'Colección', 'Precio de venta', 'Precio de compra', 'Ganancia bruta', 'Estado', 'Acciones']);

    const rowOf = (product) => within(table.getByText(product.titulo).closest('tr'));
    await waitFor(() => expect(table.getByText(withCost.titulo)).toBeInTheDocument());
    const cells = (product) => rowOf(product).getAllByRole('cell').slice(3, 6).map((cell) => cell.textContent.replace(/\s/g, ' '));
    const price = (amount) => formatPrice(amount).replace(/\s/g, ' ');
    expect(cells(withCost)).toEqual([price(120), price(45), price(75)]);
    expect(cells(withoutCost)).toEqual([price(withoutCost.precio), '—', '—']);
  });

  it('desde lg las dos columnas del admin caben en el mismo ancho del wireframe', async () => {
    const table = await renderInventory();
    const widths = table.getAllByRole('columnheader').map((header) => Number(header.className.match(/lg:w-\[calc\(([\d.]+)\/1112/)[1]));
    expect(widths.reduce((total, width) => total + width, 0)).toBe(1112);
  });
});

describe('Inventario: curador (TRD §5)', () => {
  it('el curador da de alta prendas con el mismo formulario, sin precio de compra', async () => {
    const user = userEvent.setup();
    await renderInventory({ email: CURATOR_EMAIL });
    const form = await openAddForm(user);
    expect(form.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
    expect(form.getByRole('spinbutton', { name: 'Precio de venta' })).toBeInTheDocument();
    expect(form.queryByRole('spinbutton', { name: 'Precio de compra' })).not.toBeInTheDocument();
  });

  it('el curador no ve el precio de compra ni la ganancia en la tabla ni al editar, y editar no borra el costo', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    Object.assign(target, { costo: 40 });
    const table = await renderInventory({ email: CURATOR_EMAIL, path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    expect(table.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(
      ['Producto', 'Categoría', 'Colección', 'Precio de venta', 'Estado', 'Acciones'],
    );
    expect(table.queryByText(formatPrice(40))).not.toBeInTheDocument();

    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    expect(form.queryByRole('spinbutton', { name: 'Precio de compra' })).not.toBeInTheDocument();
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '1');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.products[1].costo).toBe(40);
  });
});

describe('Inventario: pedido de la prenda reservada (pedido del 16/12/2026)', () => {
  /** Primera prenda de un pedido del seed en `state`; `minItems` pide un pedido con varias prendas. */
  function reservedBy(state, minItems = 1) {
    const order = db.orders.find((item) => item.estado_flujo === state && item.items.length >= minItems);
    const product = db.products.find((item) => item._id === order.items[0].product_id);
    return { order, product };
  }

  async function renderRow(product, options) {
    const table = await renderInventory({ path: `/admin/inventario?q=${product.sku}`, ...options });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    return within(productRows(table)[0]);
  }

  const orderDialog = (name) => within(screen.getByRole('dialog', { name }));
  const PATCH_ORDER = apiPath('/api/admin/pedidos/:codigo');

  it('marcar vendida avisa que vende el pedido entero con sus prendas y deja todas agotadas', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');
    const { order, product } = reservedBy('confirmado', 2);
    const row = await renderRow(product);
    expect(row.getByText(`Pedido ${order.codigo_orden} · Confirmado`)).toBeInTheDocument();
    expect(row.queryByRole('button', { name: `Confirmar ${product.titulo}` })).not.toBeInTheDocument();

    await user.click(row.getByRole('button', { name: `Marcar vendida ${product.titulo}` }));
    const dialog = orderDialog('¿Marcar vendida?');
    expect(dialog.getByText(new RegExp(`${order.codigo_orden}.*${order.items.length} prendas`))).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(order.estado_flujo).toBe('pagado');
    order.items.forEach((item) => expect(db.products.find((p) => p._id === item.product_id).estado_stock).toBe('vendida'));
    expect(await row.findByText('Agotado')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: `Cancelar pedido ${product.titulo}` })).not.toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('un pedido pendiente se confirma desde la fila y pasa a ofrecer «Marcar vendida»', async () => {
    const user = userEvent.setup();
    const { order, product } = reservedBy('pendiente');
    const row = await renderRow(product);
    expect(row.getByText(`Pedido ${order.codigo_orden} · Pendiente`)).toBeInTheDocument();
    expect(row.queryByRole('button', { name: `Marcar vendida ${product.titulo}` })).not.toBeInTheDocument();

    await user.click(row.getByRole('button', { name: `Confirmar ${product.titulo}` }));
    await user.click(orderDialog('¿Confirmar pedido?').getByRole('button', { name: 'Confirmar' }));

    expect(await row.findByRole('button', { name: `Marcar vendida ${product.titulo}` })).toBeInTheDocument();
    expect(order.estado_flujo).toBe('confirmado');
    expect(screen.getByRole('heading', { level: 2, name: 'Productos' })).toHaveFocus();
  });

  it('cancelar pide confirmación en el modal: «Volver» no toca nada y «Confirmar» libera las prendas', async () => {
    const user = userEvent.setup();
    const { order, product } = reservedBy('confirmado', 2);
    const row = await renderRow(product);

    await user.click(row.getByRole('button', { name: `Cancelar pedido ${product.titulo}` }));
    expect(orderDialog('¿Cancelar pedido?').getByText(new RegExp(`${order.items.length} prendas`))).toBeInTheDocument();
    await user.click(orderDialog('¿Cancelar pedido?').getByRole('button', { name: 'Volver' }));
    expect(order.estado_flujo).toBe('confirmado');

    await user.click(row.getByRole('button', { name: `Cancelar pedido ${product.titulo}` }));
    await user.click(orderDialog('¿Cancelar pedido?').getByRole('button', { name: 'Confirmar' }));
    expect(await row.findByText(STOCK_LABELS.disponible)).toBeInTheDocument();
    expect(order.estado_flujo).toBe('cancelado');
    order.items.forEach((item) => expect(db.products.find((p) => p._id === item.product_id).reservado_orden).toBeNull());
  });

  it('el curador ve la prenda reservada sin el pedido ni sus acciones (el PATCH es solo del admin)', async () => {
    const { order, product } = reservedBy('pendiente');
    const row = await renderRow(product, { email: CURATOR_EMAIL });
    expect(row.getByText(STOCK_LABELS.reservada)).toBeInTheDocument();
    expect(row.queryByText(new RegExp(order.codigo_orden))).not.toBeInTheDocument();
    expect(row.queryByRole('button', { name: new RegExp(`(Confirmar|Marcar vendida|Cancelar pedido) ${product.titulo}`) })).not.toBeInTheDocument();
  });

  it('si otro admin ya cambió el pedido, muestra el mensaje del API y recarga la fila con el estado real', async () => {
    const user = userEvent.setup();
    const { order, product } = reservedBy('pendiente');
    const message = `No es posible pasar del estado 'cancelado' a 'confirmado'`;
    server.use(
      http.patch(PATCH_ORDER, () => {
        Object.assign(order, { estado_flujo: 'cancelado' });
        Object.assign(product, { estado_stock: 'disponible', reservado_orden: null });
        return HttpResponse.json({ error: { codigo: 'TRANSICION_INVALIDA', mensaje: message } }, { status: 409 });
      }),
    );
    const row = await renderRow(product);
    await user.click(row.getByRole('button', { name: `Confirmar ${product.titulo}` }));
    const dialog = orderDialog('¿Confirmar pedido?');
    await user.click(dialog.getByRole('button', { name: 'Confirmar' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(message);
    expect(await row.findByText(STOCK_LABELS.disponible)).toBeInTheDocument();
    expect(row.queryByRole('button', { name: `Confirmar ${product.titulo}` })).not.toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('el botón del modal queda deshabilitado mientras la petición está en vuelo: un doble clic manda un solo PATCH', async () => {
    const user = userEvent.setup();
    const { order, product } = reservedBy('pendiente');
    let requests = 0;
    let release;
    const inFlight = new Promise((resolve) => {
      release = resolve;
    });
    // Sin respuesta propia, MSW sigue con el handler del mock tras soltar la petición.
    server.use(
      http.patch(PATCH_ORDER, async () => {
        requests += 1;
        await inFlight;
      }),
    );
    const row = await renderRow(product);
    await user.click(row.getByRole('button', { name: `Confirmar ${product.titulo}` }));
    const confirm = orderDialog('¿Confirmar pedido?').getByRole('button', { name: 'Confirmar' });
    await user.dblClick(confirm);
    expect(confirm).toBeDisabled();
    release();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests).toBe(1);
    expect(order.estado_flujo).toBe('confirmado');
  });

  it.each([
    ['sin pedido', null],
    ['con un pedido que ya no existe', 'ord-borrado'],
  ])('una prenda reservada %s se ve sin acciones y sin romper la fila', async (_, orderId) => {
    const product = db.products.find((item) => item.estado_stock === 'disponible');
    Object.assign(product, { estado_stock: 'reservada', reservado_orden: orderId });
    const row = await renderRow(product);
    expect(row.getByText(STOCK_LABELS.reservada)).toBeInTheDocument();
    expect(row.queryByText(/^Pedido /)).not.toBeInTheDocument();
    expect(row.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      `Editar ${product.titulo}`,
      `Eliminar ${product.titulo}`,
    ]);
  });
});

describe('Inventario: estado manual de la prenda (pedido del 16/12/2026)', () => {
  const PATCH_STOCK = apiPath('/api/admin/productos/:id/estado');
  const stockSelect = (row, product) => row.queryByRole('combobox', { name: `Estado de ${product.titulo}` });
  const manualSale = (product) =>
    db.orders.find((order) => order.origen === 'manual' && order.items.some((item) => item.product_id === product._id));
  const available = () => db.products.find((product) => product.estado_stock === 'disponible');

  async function renderRow(product, options) {
    const table = await renderInventory({ path: `/admin/inventario?q=${product.sku}`, ...options });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    return within(productRows(table)[0]);
  }

  it('el admin marca Agotado desde la lista: confirma en el modal y queda una venta manual pagada', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');
    const product = available();
    const row = await renderRow(product);
    const select = stockSelect(row, product);
    expect(select).toHaveValue('disponible');
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['Disponible', 'Agotado']);
    expect(coarsePointerShrinks(select)).toEqual([]);

    await user.selectOptions(select, 'vendida');
    const dialog = within(screen.getByRole('dialog', { name: '¿Marcar agotada?' }));
    expect(dialog.getByText(new RegExp(`${product.titulo}.*venta manual`))).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(manualSale(product)).toMatchObject({ estado_flujo: 'pagado', cliente_id: null });
    await waitFor(() => expect(stockSelect(row, product)).toHaveValue('vendida'));
    expect(screen.getByRole('heading', { level: 2, name: 'Productos' })).toHaveFocus();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('«Volver» deja la prenda como estaba, sin petición, y deshacer una venta manual la devuelve a Disponible', async () => {
    const user = userEvent.setup();
    const product = available();
    let requests = 0;
    // Sin respuesta propia, MSW sigue con el handler del mock: solo cuenta las peticiones.
    server.use(
      http.patch(PATCH_STOCK, () => {
        requests += 1;
      }),
    );
    const row = await renderRow(product);
    await user.selectOptions(stockSelect(row, product), 'vendida');
    await user.click(within(screen.getByRole('dialog', { name: '¿Marcar agotada?' })).getByRole('button', { name: 'Volver' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(stockSelect(row, product)).toHaveValue('disponible');
    expect(requests).toBe(0);

    await user.selectOptions(stockSelect(row, product), 'vendida');
    await user.click(within(screen.getByRole('dialog', { name: '¿Marcar agotada?' })).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(stockSelect(row, product)).toHaveValue('vendida'));

    await user.selectOptions(stockSelect(row, product), 'disponible');
    const undo = within(screen.getByRole('dialog', { name: '¿Volver a Disponible?' }));
    expect(undo.getByText(/anula la venta manual/)).toBeInTheDocument();
    await user.click(undo.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(stockSelect(row, product)).toHaveValue('disponible'));
    expect(manualSale(product).estado_flujo).toBe('cancelado');
    expect(requests).toBe(2);
  });

  it.each([
    ['vendida por un pedido web', () => db.products.find((product) => product.estado_stock === 'vendida'), ADMIN_EMAIL, 'Agotado'],
    ['reservada con pedido', () => db.products.find((product) => product.estado_stock === 'reservada' && product.reservado_orden), ADMIN_EMAIL, STOCK_LABELS.reservada],
    ['disponible vista por el curador', available, CURATOR_EMAIL, STOCK_LABELS.disponible],
  ])('una prenda %s muestra la etiqueta sin select', async (_, productOf, email, label) => {
    const product = productOf();
    const row = await renderRow(product, { email });
    expect(row.getByText(label)).toBeInTheDocument();
    expect(stockSelect(row, product)).toBeNull();
  });

  it('el select queda deshabilitado mientras vuela la petición: un doble clic manda un solo PATCH', async () => {
    const user = userEvent.setup();
    const product = available();
    let requests = 0;
    let release;
    const inFlight = new Promise((resolve) => {
      release = resolve;
    });
    server.use(
      http.patch(PATCH_STOCK, async () => {
        requests += 1;
        await inFlight;
      }),
    );
    const row = await renderRow(product);
    await user.selectOptions(stockSelect(row, product), 'vendida');
    const confirm = within(screen.getByRole('dialog', { name: '¿Marcar agotada?' })).getByRole('button', { name: 'Confirmar' });
    await user.dblClick(confirm);
    expect(confirm).toBeDisabled();
    expect(stockSelect(row, product)).toBeDisabled();
    release();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests).toBe(1);
    expect(manualSale(product)).toBeDefined();
  });

  it('si otro admin ya la vendió, muestra el mensaje del API y recarga la fila con el estado real', async () => {
    const user = userEvent.setup();
    const product = available();
    const message = 'La prenda cambió de estado mientras tanto. Recarga para ver cómo quedó.';
    server.use(
      http.patch(PATCH_STOCK, () => {
        Object.assign(product, { estado_stock: 'vendida' });
        return HttpResponse.json({ error: { codigo: 'NO_DISPONIBLE', mensaje: message } }, { status: 409 });
      }),
    );
    const row = await renderRow(product);
    await user.selectOptions(stockSelect(row, product), 'vendida');
    const dialog = within(screen.getByRole('dialog', { name: '¿Marcar agotada?' }));
    await user.click(dialog.getByRole('button', { name: 'Confirmar' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(message);
    expect(await row.findByText('Agotado')).toBeInTheDocument();
    expect(stockSelect(row, product)).toBeNull();
    await user.click(dialog.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
