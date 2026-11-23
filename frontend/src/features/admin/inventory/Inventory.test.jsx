import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { db } from '@/mocks/db';
import { effectiveStock } from '@/mocks/http';
import { server } from '@/mocks/server';
import { login, logout } from '@/services/authService';
import { contrastRatio } from '@/test/contrast';
import AdminRoutes from '../AdminRoutes';
import { RequireRole } from '../shell/RequireRole';
import Inventory from './Inventory';
import { ADD_PRODUCT_PARAM } from './addProductParam';
import { PAGE_SIZE } from './useProductPages';

const ADMIN_EMAIL = 'admin@vintagitozzz.test';
const CURATOR_EMAIL = 'curador@vintagitozzz.test';

/** `insidePanel` monta la pantalla en las rutas reales del panel, con el lienzo de AdminLayout. */
async function renderInventory({ email = ADMIN_EMAIL, path = '/admin/inventario', insidePanel = false, aside = null } = {}) {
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
      <ToastProvider>
        <AuthProvider>
          {aside}
          {page}
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
  return within(await screen.findByRole('table', { name: 'Productos' }));
}

const productRows = (table) => table.getAllByRole('row').slice(1);
const unsold = () => db.products.filter((product) => effectiveStock(product) !== 'vendida');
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

describe('Inventario: tabla de productos', () => {
  it('lee ?q= del buscador de la barra superior y busca por SKU', async () => {
    const target = db.products[4];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    expect(productRows(table)[0]).toHaveTextContent(target.titulo);
    expect(screen.getByRole('searchbox', { name: 'Buscar por nombre o SKU' })).toHaveValue(target.sku);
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
    expect(productRows(table)).toHaveLength(PAGE_SIZE);
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  });

  it('los encabezados de la tabla cumplen contraste AA sobre su fondo', async () => {
    const table = await renderInventory();
    table.getAllByRole('columnheader').forEach((header) => expect(contrastRatio(header)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL));
  });

  it('elimina una prenda tras confirmar y avisa si un pedido la usa', async () => {
    const user = userEvent.setup();
    const ordered = db.products.find((product) => product._id === db.orders[0].items[0].product_id);
    const table = await renderInventory({ path: `/admin/inventario?q=${ordered.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Eliminar ${ordered.titulo}` }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Eliminar producto?' }));
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText(/está en un pedido/)).toBeInTheDocument();
  });
});

describe('Inventario: alta y edición de prendas (RF-16, RF-17)', () => {
  it('abre el alta de prenda al llegar desde «Añadir producto» de Inicio', async () => {
    const user = userEvent.setup();
    await renderInventory({ path: `/admin/inventario?${ADD_PRODUCT_PARAM}` });
    const form = await screen.findByRole('dialog', { name: 'Añadir prenda' });
    await user.click(within(form).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog', { name: 'Añadir prenda' })).not.toBeInTheDocument();
  });

  it('crea una prenda programada con su fecha y la muestra en la tabla', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const form = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Chompa sintética');
    await user.selectOptions(form.getByRole('combobox', { name: 'Categoría' }), db.types[2].nombre);
    await user.selectOptions(form.getByRole('combobox', { name: 'Colección' }), db.collections[0].nombre);
    await user.type(form.getByRole('spinbutton', { name: 'Precio' }), '150');
    await user.selectOptions(form.getByRole('combobox', { name: 'Publicación' }), 'Programada');
    await user.type(form.getByLabelText('Publicar el'), '2099-01-01T10:00');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products.at(-1).titulo).toBe('Chompa sintética'));
    expect(db.products.at(-1).estado_publicacion).toBe('programada');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el error del API sin cerrar el formulario', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    const form = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    expect(await form.findByRole('alert')).toHaveTextContent('El nombre es obligatorio');
  });

  it('edita el precio de una prenda existente', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    const table = await renderInventory({ path: `/admin/inventario?q=${target.sku}` });
    await waitFor(() => expect(productRows(table)).toHaveLength(1));
    await user.click(table.getByRole('button', { name: `Editar ${target.titulo}` }));
    const form = within(await screen.findByRole('dialog', { name: 'Editar prenda' }));
    const price = form.getByRole('spinbutton', { name: 'Precio' });
    await user.clear(price);
    await user.type(price, '999');
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(db.products[1].precio).toBe(999));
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

  it('quita la única foto de la prenda', async () => {
    const user = userEvent.setup();
    const target = db.products[1];
    target.imagenes = ['products/unica'];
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

  it('crea una colección desde «+ Añadir colección» y la deja elegida', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    await user.click(screen.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), 'Gorras');
    await user.selectOptions(modal.getByRole('combobox', { name: 'Estilo' }), db.styles[0].nombre);
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    const form = within(await screen.findByRole('dialog', { name: 'Añadir prenda' }));
    await waitFor(() => expect(form.getByRole('combobox', { name: 'Colección' })).toHaveDisplayValue('Gorras'));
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
    await user.selectOptions(modal.getByRole('combobox', { name: 'Estilo' }), db.styles[0].nombre);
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

describe('Inventario: permisos del curador (TRD §5)', () => {
  it('no muestra costo ni predicción al curador', async () => {
    const user = userEvent.setup();
    await renderInventory({ email: CURATOR_EMAIL });
    expect(screen.queryByRole('region', { name: /Predicción/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    expect(screen.queryByRole('spinbutton', { name: 'Costo' })).not.toBeInTheDocument();
  });

  it('muestra el costo al administrador', async () => {
    const user = userEvent.setup();
    await renderInventory();
    await user.click(screen.getByRole('button', { name: '+ Añadir producto' }));
    expect(screen.getByRole('spinbutton', { name: 'Costo' })).toBeInTheDocument();
  });
});

describe('Inventario: predicción de demanda (RF-23, RNF-09)', () => {
  it('muestra el rango, la fecha de entrenamiento y el origen', async () => {
    await renderInventory();
    const forecast = within(await screen.findByRole('region', { name: /Predicción/ }));
    expect(await forecast.findByText(/Promedio móvil/)).toBeInTheDocument();
    expect(forecast.getByText(/Último entrenamiento/)).toBeInTheDocument();
    expect(forecast.getAllByText(/\d+ a \d+ prendas/).length).toBeGreaterThan(0);
    forecast.getAllByText(/En las próximas/).forEach((note) => expect(contrastRatio(note)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL));
  });

  it('avisa si el servicio de predicción no responde y el inventario sigue usable', async () => {
    server.use(
      http.get('*/api/admin/predicciones', () =>
        HttpResponse.json({ error: { codigo: 'IA_NO_DISPONIBLE', mensaje: 'Servicio de IA no disponible' } }, { status: 503 }),
      ),
    );
    const table = await renderInventory();
    const forecast = within(await screen.findByRole('region', { name: /Predicción/ }));
    expect(await forecast.findByRole('alert')).toHaveTextContent(/no responde/);
    expect(productRows(table).length).toBeGreaterThan(0);
  });
});

describe('Inventario: estilos, colecciones y tipos (RF-16)', () => {
  it('avisa con el 409 al borrar un tipo con prendas', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const taxonomies = within(screen.getByRole('region', { name: 'Estilos, colecciones y tipos' }));
    await user.click(taxonomies.getByRole('button', { name: `Eliminar ${db.types[0].nombre}` }));
    expect(await screen.findByText(/tiene prendas o colecciones/)).toBeInTheDocument();
  });

  it('crea un tipo de prenda nuevo', async () => {
    const user = userEvent.setup();
    await renderInventory();
    const taxonomies = within(screen.getByRole('region', { name: 'Estilos, colecciones y tipos' }));
    await user.type(taxonomies.getByRole('textbox', { name: 'Nuevo tipo de prenda' }), 'Gorras');
    await user.click(taxonomies.getByRole('button', { name: 'Añadir tipo de prenda' }));
    await waitFor(() => expect(db.types.some((type) => type.nombre === 'Gorras')).toBe(true));
  });

  it.each(['Nuevo estilo', 'Nuevo tipo de prenda'])('el campo «%s» tiene una etiqueta visible con contraste AA', async (name) => {
    await renderInventory();
    const taxonomies = within(screen.getByRole('region', { name: 'Estilos, colecciones y tipos' }));
    const [label] = taxonomies.getByRole('textbox', { name }).labels;
    expect(label).toHaveTextContent(name);
    expect(contrastRatio(label)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });
});
