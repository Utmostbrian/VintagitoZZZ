import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveAnalyticsConsent } from '@/lib/analytics';
import { db } from '@/mocks/db';
import CatalogPage from './CatalogPage';
import { renderCatalogRoute } from './testing';

const available = () => db.products.find((product) => product.estado_stock === 'disponible');
const openProduct = (product) =>
  renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url: `/catalogo?prenda=${product._id}` });

afterEach(() => {
  delete navigator.share;
});

describe('ProductModal (P-03)', () => {
  it('abre la ficha con ?prenda y oculta los campos que la prenda no tiene (RF-04)', async () => {
    const product = available();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText(/pieza única/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Llevar al Carrito' })).toBeEnabled();
    expect(within(dialog).queryByText(/talla/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/largo/i)).not.toBeInTheDocument();
  });

  it('muestra talla, estado, medidas, estilo y colección cuando están cargados (RF-04)', async () => {
    const product = available();
    Object.assign(product, { talla_etiqueta: 'L - XL', condicion: 10, medidas_cm: { pecho: 69, largo: 74, cintura: null } });
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText('Talla L - XL')).toBeInTheDocument();
    expect(within(dialog).getByText('Estado 10/10')).toBeInTheDocument();
    expect(within(dialog).getByText('Largo: 74 cm')).toBeInTheDocument();
    expect(within(dialog).getByText('Ancho: 69 cm')).toBeInTheDocument();
    expect(within(dialog).queryByText(/cintura/i)).not.toBeInTheDocument();
    const style = db.styles.find((item) => item._id === product.estilo_id);
    expect(within(dialog).getByText(`Estilo: ${style.nombre}`)).toBeInTheDocument();
  });

  it('una prenda reservada muestra su estado y no se puede llevar al carrito (RF-04)', async () => {
    const product = available();
    product.estado_stock = 'reservada';
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText('Reservada')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Llevar al Carrito' })).not.toBeInTheDocument();
  });

  it('lleva la prenda al carrito una sola vez y registra view_item y add_to_cart (RF-07, RF-25)', async () => {
    saveAnalyticsConsent(true);
    const product = available();
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getByRole('button', { name: 'Llevar al Carrito' }));
    expect(within(dialog).getByRole('button', { name: 'Ya está en el carrito' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem('vtz-carrito')).map((entry) => entry.id)).toEqual([product._id]);
    await waitFor(() => expect(db.events.map((event) => event.tipo)).toEqual(expect.arrayContaining(['view_item', 'add_to_cart'])));
  });

  it('comparte con el menú del teléfono un enlace con UTM (RF-14)', async () => {
    navigator.share = vi.fn().mockResolvedValue();
    const product = available();
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getByRole('button', { name: 'Compartir' }));
    const { url } = navigator.share.mock.calls[0][0];
    const shared = new URL(url);
    expect(shared.searchParams.get('prenda')).toBe(product._id);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach((key) => expect(shared.searchParams.get(key)).toBeTruthy());
  });

  it('cambia la foto principal con las miniaturas', async () => {
    const product = db.products.find((item) => item.estado_stock === 'disponible' && item.imagenes.length > 1);
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getByRole('button', { name: 'Ver foto 2' }));
    expect(within(dialog).getByRole('img', { name: `${product.titulo}, foto 2` })).toBeInTheDocument();
  });

  it('enlaza las publicaciones donde aparece la prenda (RF-14)', async () => {
    const post = db.site.publicaciones[0];
    const product = db.products.find((item) => item.slug === post.productos[0]);
    product.estado_stock = 'disponible';
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByRole('link', { name: new RegExp(post.plataforma, 'i') })).toHaveAttribute('href', post.url);
  });

  it('cerrar la ficha quita ?prenda de la URL', async () => {
    const product = available();
    const user = userEvent.setup();
    const { router } = openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).not.toContain('prenda');
  });

  it('avisa si la prenda no existe', async () => {
    renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url: '/catalogo?prenda=prd-inexistente' });
    expect(await screen.findByText(/esta prenda ya no está publicada/i)).toBeInTheDocument();
  });
});
