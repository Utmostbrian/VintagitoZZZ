import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { FADE_IN } from '@/features/landing/cardMotion';
import { IDLE_WAIT_MS } from '@/test/idle';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { db } from '@/mocks/db';
import { orderHandlers } from '@/mocks/handlers/orders';
import { server } from '@/mocks/server';
import { acceptGa4, answerClientIdRequest, gaEvent, resetGa4 } from '@/test/ga4';
import { metaContent } from '@/test/head';
import CartPage from './CartPage';

const availableProducts = () => db.products.filter((product) => product.estado_stock === 'disponible' && product.estado_publicacion === 'publicada');

function renderCart(productIds) {
  localStorage.setItem('vtz-carrito', JSON.stringify(productIds.map((id) => ({ id, addedAt: '2026-11-20T12:00:00.000Z' }))));
  const router = createMemoryRouter(
    [
      { path: '/carrito', element: <CartPage /> },
      { path: '/catalogo', element: <p>Catálogo</p> },
    ],
    { initialEntries: ['/carrito'] },
  );
  return render(
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>,
  );
}

// Testing Library colapsa el espacio duro que pone Intl.NumberFormat; el esperado se normaliza igual.
const price = (amount) => formatPrice(amount).replace(/\s/g, ' ');

const storedCartIds = () => JSON.parse(localStorage.getItem('vtz-carrito')).map((entry) => entry.id);

function recordOrderRequests() {
  const requests = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname === '/api/pedidos') requests.push(request.headers.get('Idempotency-Key'));
  });
  return requests;
}

async function goToOrderForm(user) {
  await user.click(await screen.findByRole('button', { name: 'Confirmar' }));
  await user.type(screen.getByLabelText(/nombre/i), 'Camila Prueba');
  await user.type(screen.getByLabelText(/celular/i), '+591 700-00009');
  await user.click(screen.getByLabelText(/acepto el aviso de privacidad/i));
}

const notFeaturedProducts = () => availableProducts().filter((product) => !product.destacado);
const recommendedAddButtons = () => screen.findAllByRole('button', { name: /^Agregar .* al carrito$/ });
const productAddedBy = (addButton) => db.products.find((product) => addButton.getAttribute('aria-label') === `Agregar ${product.titulo} al carrito`);
const pageTitle = () => screen.getByRole('heading', { level: 1, name: 'Mi carrito' });
const announcement = () => screen.getByRole('status');

const cartList = () => screen.getByRole('region', { name: 'Producto' });
const summarySubtotal = () => within(screen.getByRole('region', { name: 'Resumen del pedido' })).getByText('Subtotal').nextElementSibling;
const sendOrderButton = () => screen.getByRole('button', { name: 'Enviar pedido' });

let openSpy;
beforeEach(() => {
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
});
afterEach(() => {
  server.events.removeAllListeners();
  vi.restoreAllMocks();
});

describe('CartPage (P-04 a P-06)', () => {
  it('pide a los buscadores no indexar el carrito', async () => {
    renderCart([]);
    await screen.findByRole('heading', { level: 1, name: 'Mi carrito' });
    expect(metaContent('name="robots"')).toBe('noindex, nofollow');
  });

  it('vacío muestra la tarjeta «Producto» con una línea de texto y «Seguir comprando», sin resumen', async () => {
    renderCart([]);
    expect(await within(await screen.findByRole('region', { name: 'Producto' })).findByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(within(cartList()).getByRole('link', { name: 'Seguir comprando' })).toHaveAttribute('href', '/catalogo');
    expect(screen.queryByRole('region', { name: 'Resumen del pedido' })).not.toBeInTheDocument();
  });

  it('desde lg la tarjeta y el ticket reparten el ancho en columnas fluidas con los márgenes y el hueco del wireframe', async () => {
    const [product] = availableProducts();
    renderCart([product._id]);

    const summary = await screen.findByRole('region', { name: 'Resumen del pedido' });
    const layout = cartList().parentElement;
    expect(layout).toHaveClass('grid', 'lg:grid-cols-[727fr_537fr]', 'lg:gap-x-[41px]', 'lg:ml-[64px]', 'lg:mr-[71px]');
    expect(summary.parentElement).toBe(layout);
    expect(summary).toHaveClass('lg:mt-[8.53px]', 'lg:mb-[7.68px]');
    expect(pageTitle()).toHaveClass('lg:ml-[71.5px]');
    expect(screen.getByText('Revisa tus productos antes de continuar')).toHaveClass('lg:ml-[72.5px]');

    expect(screen.getByRole('heading', { level: 2, name: 'Prendas que te pueden interesar' })).toHaveClass('lg:ml-[90px]');
    expect((await recommendedAddButtons())[0].closest('ul')).toHaveClass(
      'lg:ml-[90px]',
      'lg:mr-[76px]',
      'lg:grid-cols-4',
      'lg:gap-x-[79px]',
    );
    expect(document.querySelector('main, body').innerHTML).not.toMatch(/wf-cx|lg:w-\[(727|537)px\]|repeat\(4,259px\)/);

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(screen.getByRole('form', { name: 'Tus datos' }).parentElement).toBe(layout);
  });

  // Correcciones del 15/12/2026: el ticket lista cada prenda con su precio antes del subtotal y su botón dice «Confirmar».
  it('el resumen de la revisión lista cada prenda con su precio antes del subtotal', async () => {
    const [first, second] = availableProducts();
    renderCart([first._id, second._id]);

    const summary = await screen.findByRole('region', { name: 'Resumen del pedido' });
    const rows = await within(summary).findAllByRole('listitem');
    const spaced = (text) => text.replace(/\s/g, ' ');
    expect(rows.map((row) => spaced(row.textContent))).toEqual([first, second].map((product) => spaced(`${product.titulo}${price(product.precio)}`)));
    expect(within(summary).getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
  });

  // Los 45 px del wireframe móvil de 892 px se escalan al ancho de la ventana; desde lg vuelven a 45 px.
  it('la tarjeta «Producto» usa el radio escalado bajo lg y el de escritorio desde lg', async () => {
    const [product] = availableProducts();
    renderCart([product._id]);
    await screen.findByRole('region', { name: 'Resumen del pedido' });
    expect(screen.getByRole('region', { name: 'Producto' })).toHaveClass('rounded-cart-mobile', 'lg:rounded-cart');
  });

  it('«Tus datos» pide nombre, celular y aviso, con «Enviar pedido» y «Volver al carrito» como el wireframe corregido', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    renderCart([product._id]);
    await goToOrderForm(user);

    const form = screen.getByRole('form', { name: 'Tus datos' });
    expect(within(form).getByLabelText('Nombre')).toBeInTheDocument();
    expect(within(form).getByLabelText('Celular')).toHaveAccessibleDescription(/código de país/);
    expect(within(form).getByRole('checkbox', { name: 'Acepto el aviso de privacidad' })).toBeInTheDocument();
    expect(within(form).getAllByRole('button').map((button) => button.textContent)).toEqual(['Enviar pedido', 'Volver al carrito']);
  });

  // El carrito no usa el lienzo de 892 px: bajo lg las recomendadas guardan las medidas de escritorio. Con las del lienzo,
  // a 390 px la etiqueta «Disponible» medía 198 × 45 y abría scroll horizontal.
  it('las recomendadas, fuera del lienzo móvil, solo toman sus medidas dentro de .mobile-canvas', async () => {
    renderCart([]);
    const card = (await recommendedAddButtons())[0].closest('article');
    expect(card.closest('.mobile-canvas')).toBeNull();
    const belowLgClasses = [card, ...card.querySelectorAll('*')].flatMap((element) =>
      [...element.classList].filter((name) => name.startsWith('max-lg:')),
    );
    expect(belowLgClasses.length).toBeGreaterThan(0);
    expect(belowLgClasses.filter((name) => !name.startsWith('max-lg:in-[.mobile-canvas]:'))).toEqual([]);
    expect(card.querySelector('a')).toHaveClass('aspect-[263/287]', 'border-2');
    expect(within(card).getByText('Disponible')).toHaveClass('h-[27px]', 'pr-[7.5px]', 'pl-[7.5px]', 'text-xl');
    expect(card.lastElementChild).toHaveClass('h-[111px]');
    expect(within(card).getByRole('heading', { level: 3 })).toHaveClass('truncate', 'text-base');
    expect(within(card).getByRole('button')).toHaveClass('size-11');
  });

  // Con las medidas del lienzo sin prefijo (text-[41px] en 9b51b72) el precio pasaba de 29,6 a 41 px en /carrito y en
  // escritorio. Fuera del lienzo la etiqueta, el precio, el cuerpo y el ícono solo llevan sus clases sin prefijo de escritorio.
  it('fuera del lienzo móvil la etiqueta, el precio, el cuerpo y el ícono de la recomendada no llevan medidas del lienzo sin prefijo', async () => {
    renderCart([]);
    const addButton = (await recommendedAddButtons())[0];
    const card = addButton.closest('article');
    const unprefixedClasses = (element) => [...element.classList].filter((name) => !name.includes(':'));
    expect(unprefixedClasses(within(card).getByText(price(productAddedBy(addButton).precio)))).toEqual([
      'mt-[11px]',
      'font-heading',
      'text-[1.85rem]',
      'leading-none',
    ]);
    expect(unprefixedClasses(within(card).getByText('Disponible'))).toEqual([
      'inline-block', 'bg-ink', 'px-1.5', 'py-0.5', 'font-heading', 'text-base', 'leading-tight', 'text-paper',
      'absolute', 'top-[calc(100%-114px)]', 'flex', 'h-[27px]', 'items-center', 'pt-0', 'pr-[7.5px]', 'pb-[3px]', 'pl-[7.5px]',
      'text-xl', 'leading-none', 'left-0',
    ]);
    expect(unprefixedClasses(card.lastElementChild)).toEqual(['relative', 'h-[111px]', 'border-2', 'border-t-0', 'border-ink', 'pt-[40px]', 'pr-11', 'pl-[14px]']);
    expect(unprefixedClasses(addButton.querySelector('[aria-hidden]'))).toEqual(['inline-block', 'shrink-0', 'bg-current', 'aspect-[28.96/25.13]', 'w-[28.96px]']);
  });

  it('mientras carga muestra una línea de texto y no bloques de esqueleto', async () => {
    const [product] = availableProducts();
    server.use(
      http.get('*/api/productos/:id', async () => {
        await delay(200);
      }),
    );
    const { container } = renderCart([product._id]);

    expect(screen.getByText('Cargando tu carrito…')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeNull();
    expect(await within(await screen.findByRole('region', { name: 'Producto' })).findByText(product.titulo)).toBeInTheDocument();
  });

  it('el botón para quitar muestra el ícono de basura del wireframe', async () => {
    const [product] = availableProducts();
    renderCart([product._id]);

    const removeButton = await screen.findByRole('button', { name: `Quitar ${product.titulo} del carrito` });
    expect(removeButton.querySelector('img')).toHaveAttribute('src', '/assets/icons/basura.webp');
  });

  it('al abrir retira las prendas no disponibles, las nombra y recalcula el total (RF-08)', async () => {
    const [available] = availableProducts();
    const sold = db.products.find((product) => product.estado_stock === 'vendida');
    renderCart([available._id, sold._id]);

    await waitFor(() => expect(announcement()).toHaveTextContent(new RegExp(`Ya no está disponible.*${sold.titulo}`)));
    expect(within(cartList()).getByText(available.titulo)).toBeInTheDocument();
    expect(within(cartList()).queryByText(sold.titulo)).not.toBeInTheDocument();
    expect(summarySubtotal()).toHaveTextContent(price(available.precio));
    await waitFor(() => expect(storedCartIds()).toEqual([available._id]));
  });

  it('quita una prenda con su botón y recalcula el subtotal (RF-07)', async () => {
    const user = userEvent.setup();
    const [first, second] = availableProducts();
    renderCart([first._id, second._id]);

    await user.click(await screen.findByRole('button', { name: `Quitar ${first.titulo} del carrito` }));
    expect(within(cartList()).queryByText(first.titulo)).not.toBeInTheDocument();
    expect(summarySubtotal()).toHaveTextContent(price(second.precio));
  });

  it('no envía el pedido sin aceptar el aviso de privacidad (RNF-07)', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    renderCart([product._id]);

    await user.click(await screen.findByRole('button', { name: 'Confirmar' }));
    await user.type(screen.getByLabelText(/nombre/i), 'Camila Prueba');
    await user.type(screen.getByLabelText(/celular/i), '59170000009');
    await user.click(sendOrderButton());

    expect(await screen.findByText('Acepta el aviso de privacidad para enviar tu pedido.')).toBeInTheDocument();
    expect(screen.getByLabelText(/acepto el aviso de privacidad/i)).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it('no envía el pedido sin nombre: muestra el error y lleva el foco al campo (RF-09)', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    renderCart([product._id]);

    await user.click(await screen.findByRole('button', { name: 'Confirmar' }));
    await user.type(screen.getByLabelText(/nombre/i), '   ');
    await user.type(screen.getByLabelText(/celular/i), '59170000009');
    await user.click(screen.getByLabelText(/acepto el aviso de privacidad/i));
    await user.click(sendOrderButton());

    expect(await screen.findByText('Escribe tu nombre.')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it.each(['abc', '7000000', '5917000000912345'])('no envía el pedido con el teléfono «%s»: muestra el error y lleva el foco al campo (RF-09, TRD 4.1)', async (phone) => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    renderCart([product._id]);

    await user.click(await screen.findByRole('button', { name: 'Confirmar' }));
    await user.type(screen.getByLabelText(/nombre/i), 'Camila Prueba');
    await user.type(screen.getByLabelText(/celular/i), phone);
    await user.click(screen.getByLabelText(/acepto el aviso de privacidad/i));
    await user.click(sendOrderButton());

    expect(await screen.findByText('Escribe tu celular con código de país, por ejemplo 591 70000000.')).toBeInTheDocument();
    expect(screen.getByLabelText(/celular/i)).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it('con 422 muestra el mensaje que devuelve el servidor y no el genérico de conexión (TRD 4)', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const serverMessage = 'El teléfono no tiene WhatsApp activo';
    server.use(http.post('*/api/pedidos', () => HttpResponse.json({ error: { codigo: 'DATOS_INVALIDOS', mensaje: serverMessage } }, { status: 422 }), { once: true }));
    renderCart([product._id]);
    await goToOrderForm(user);

    await user.click(sendOrderButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(serverMessage);
    expect(screen.getByRole('alert')).not.toHaveTextContent(/revisa tu conexión/i);
  });

  it('mientras se envía el pedido el botón dice «Enviando…» y queda marcado como ocupado (RNF-04)', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    // Responde con fallo de red para que un envío aún pendiente no cree un pedido en el test siguiente.
    server.use(
      http.post('*/api/pedidos', async () => {
        await delay(200);
        return HttpResponse.error();
      }),
    );
    renderCart([product._id]);
    await goToOrderForm(user);
    const sendButton = sendOrderButton();

    await user.click(sendButton);

    expect(sendButton).toHaveTextContent('Enviando…');
    expect(sendButton).toHaveAttribute('aria-busy', 'true');
    expect(sendButton).toHaveAttribute('aria-disabled', 'true');
    expect(sendButton).toHaveFocus();
    await screen.findByRole('alert');
    expect(sendButton).toHaveTextContent(/^Enviar pedido$/);
    expect(sendButton).toHaveAttribute('aria-busy', 'false');
  });

  it('CP-01: crea el pedido, muestra código, total y plazo, abre el enlace de la API y vacía el carrito', async () => {
    const user = userEvent.setup();
    const [first, second] = availableProducts();
    renderCart([first._id, second._id]);

    await goToOrderForm(user);
    await user.click(sendOrderButton());

    const order = await waitFor(() => {
      expect(db.orders.at(-1).items).toHaveLength(2);
      return db.orders.at(-1);
    });
    const confirmation = await screen.findByRole('region', { name: 'Pedido registrado' });
    expect(within(confirmation).getByText(order.codigo_orden)).toBeInTheDocument();
    expect(within(confirmation).getByText(price(first.precio + second.precio))).toBeInTheDocument();
    expect(within(confirmation).getByText(/reservadas hasta las/i)).toBeInTheDocument();
    expect(openSpy).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/\d+\?text=/), '_blank', 'noopener');
    expect(within(confirmation).getByRole('link', { name: /abrir whatsapp/i })).toHaveAttribute('href', openSpy.mock.calls[0][0]);
    expect(db.customers.find((customer) => customer._id === order.cliente_id).telefono).toBe('59170000009');
    expect(db.products.find((product) => product._id === first._id).estado_stock).toBe('reservada');
    expect(storedCartIds()).toEqual([]);
  });

  it('una prenda agregada desde las recomendadas entra a la lista, al subtotal y al pedido (RF-07)', async () => {
    const user = userEvent.setup();
    const [inCart] = notFeaturedProducts();
    renderCart([inCart._id]);

    const [addButton] = await recommendedAddButtons();
    const added = productAddedBy(addButton);
    await user.click(addButton);

    expect(await within(cartList()).findByText(added.titulo)).toBeInTheDocument();
    expect(summarySubtotal()).toHaveTextContent(price(inCart.precio + added.precio));
    await goToOrderForm(user);
    await user.click(sendOrderButton());
    await screen.findByRole('region', { name: 'Pedido registrado' });
    expect(db.orders.at(-1).items.map((item) => item.product_id)).toEqual([inCart._id, added._id]);
  });

  it('dos recomendadas agregadas mientras la ficha de la primera aún carga entran ambas a la lista y al pedido (RF-07)', async () => {
    const user = userEvent.setup();
    const [inCart] = notFeaturedProducts();
    renderCart([inCart._id]);
    const [firstButton] = await recommendedAddButtons();
    const first = productAddedBy(firstButton);
    // Sin respuesta propia, la petición sigue al handler real tras la espera: simula el arranque en frío de la API.
    server.use(
      http.get('*/api/productos/:id', async () => {
        await delay(300);
      }),
    );

    await user.click(firstButton);
    const [secondButton] = await recommendedAddButtons();
    const second = productAddedBy(secondButton);
    await user.click(secondButton);

    expect(await within(await screen.findByRole('region', { name: 'Producto' }, { timeout: 3000 })).findByText(second.titulo)).toBeInTheDocument();
    expect(within(cartList()).getByText(first.titulo)).toBeInTheDocument();
    expect(summarySubtotal()).toHaveTextContent(price(inCart.precio + first.precio + second.precio));
    await goToOrderForm(user);
    await user.click(sendOrderButton());
    await screen.findByRole('region', { name: 'Pedido registrado' }, { timeout: 3000 });
    expect(db.orders.at(-1).items.map((item) => item.product_id)).toEqual([inCart._id, first._id, second._id]);
  });

  it('al quitar una prenda con el teclado el foco pasa al botón de la prenda vecina (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const [first, second] = availableProducts();
    renderCart([first._id, second._id]);

    (await screen.findByRole('button', { name: `Quitar ${first.titulo} del carrito` })).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: `Quitar ${second.titulo} del carrito` })).toHaveFocus();
  });

  it('al quitar la última prenda con el teclado el foco pasa al título de la página (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const [only] = availableProducts();
    renderCart([only._id]);

    (await screen.findByRole('button', { name: `Quitar ${only.titulo} del carrito` })).focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(pageTitle()).toHaveFocus();
  });

  it('al agregar una recomendada con el teclado el foco pasa a la recomendada vecina y se anuncia lo agregado (WCAG 2.4.3, RNF-04)', async () => {
    const user = userEvent.setup();
    const [inCart] = notFeaturedProducts();
    renderCart([inCart._id]);
    const [addButton, neighbourButton] = await recommendedAddButtons();
    const added = productAddedBy(addButton);

    addButton.focus();
    await user.keyboard('{Enter}');

    expect(addButton).not.toBeInTheDocument();
    expect(neighbourButton).toHaveFocus();
    expect(announcement()).toHaveTextContent(`Agregaste ${added.titulo} al carrito.`);
  });

  it('al agregar la única recomendada con el teclado el foco pasa al título de la página (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const [inCart] = notFeaturedProducts();
    const [onlyFeatured, ...otherFeatured] = availableProducts().filter((product) => product.destacado);
    otherFeatured.forEach((product) => {
      db.products.find((stored) => stored._id === product._id).destacado = null;
    });
    renderCart([inCart._id]);

    const [addButton] = await recommendedAddButtons();
    expect(addButton).toHaveAccessibleName(`Agregar ${onlyFeatured.titulo} al carrito`);
    addButton.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Prendas que te pueden interesar' })).not.toBeInTheDocument());
    expect(pageTitle()).toHaveFocus();
  });

  it('si la verificación de stock al enviar vacía el carrito, el foco pasa al título de la página (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const [lost] = notFeaturedProducts();
    renderCart([lost._id]);
    await goToOrderForm(user);
    server.use(
      http.post(
        '*/api/productos/disponibilidad',
        async ({ request }) => {
          const { ids } = await request.json();
          return HttpResponse.json(ids.map((id) => ({ id, estado_stock: 'vendida' })));
        },
        { once: true },
      ),
    );

    sendOrderButton().focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(pageTitle()).toHaveFocus();
  });

  it('«Volver al carrito» lleva el foco al título de la página (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    renderCart([product._id]);
    await user.click(await screen.findByRole('button', { name: 'Confirmar' }));

    screen.getByRole('button', { name: 'Volver al carrito' }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
    expect(pageTitle()).toHaveFocus();
  });

  it('si la verificación de stock vacía el carrito en el paso de datos, agregar una recomendada vuelve a la revisión del carrito (RF-08)', async () => {
    const user = userEvent.setup();
    const [lost] = notFeaturedProducts();
    renderCart([lost._id]);
    await goToOrderForm(user);
    server.use(
      http.post(
        '*/api/productos/disponibilidad',
        async ({ request }) => {
          const { ids } = await request.json();
          return HttpResponse.json(ids.map((id) => ({ id, estado_stock: 'vendida' })));
        },
        { once: true },
      ),
    );
    await user.click(sendOrderButton());
    await screen.findByText('Tu carrito está vacío');

    const [addButton] = await recommendedAddButtons();
    const added = productAddedBy(addButton);
    await user.click(addButton);

    expect(await within(screen.getByRole('region', { name: 'Producto' })).findByText(added.titulo)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tus datos' })).not.toBeInTheDocument();
  });

  it('si una ficha falla con 5xx muestra el error y conserva el carrito, sin dejar pedir lo demás (RNF-04)', async () => {
    const [kept, failing] = availableProducts();
    server.use(
      http.get('*/api/productos/:id', ({ params }) => {
        if (params.id === failing._id) return HttpResponse.json({ error: { codigo: 'NO_DISPONIBLE', mensaje: 'Servicio no disponible' } }, { status: 503 });
      }),
    );
    renderCart([kept._id, failing._id]);

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar tu carrito. Recarga la página para intentarlo de nuevo.');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
    expect(storedCartIds()).toEqual([kept._id, failing._id]);
  });

  it('si todas las fichas dan 404 retira las prendas y muestra el carrito vacío (RF-08)', async () => {
    const [unpublished] = availableProducts();
    db.products.find((product) => product._id === unpublished._id).estado_publicacion = 'borrador';
    renderCart([unpublished._id]);

    expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(storedCartIds()).toEqual([]));
  });

  it('CP-03: con 409 retira la prenda perdida, la nombra, recalcula el total y no abre WhatsApp', async () => {
    const user = userEvent.setup();
    const [lost, kept] = availableProducts();
    // La consulta de disponibilidad llega antes de que el comprador 2 reserve la prenda.
    server.use(
      http.post('*/api/productos/disponibilidad', async ({ request }) => {
        const { ids } = await request.json();
        return HttpResponse.json(ids.map((id) => ({ id, estado_stock: 'disponible' })));
      }),
    );
    renderCart([lost._id, kept._id]);
    await goToOrderForm(user);
    Object.assign(db.products.find((product) => product._id === lost._id), {
      estado_stock: 'reservada',
      reservado_hasta: new Date(Date.now() + 30 * 60_000).toISOString(),
    });
    const ordersBefore = db.orders.length;

    await user.click(sendOrderButton());

    await waitFor(() => expect(announcement()).toHaveTextContent(new RegExp(`Ya no está disponible.*${lost.titulo}`)));
    const summary = screen.getByRole('region', { name: 'Resumen del pedido' });
    expect(summarySubtotal()).toHaveTextContent(price(kept.precio));
    expect(within(summary).getByText(kept.titulo)).toBeInTheDocument();
    expect(within(summary).queryByText(lost.titulo)).not.toBeInTheDocument();
    expect(sendOrderButton()).toBeEnabled();
    expect(openSpy).not.toHaveBeenCalled();
    expect(db.orders).toHaveLength(ordersBefore);
    expect(db.products.find((product) => product._id === kept._id).estado_stock).toBe('disponible');
    expect(storedCartIds()).toEqual([kept._id]);
  });

  it('CP-05: dos toques seguidos crean un solo pedido y un solo begin_checkout', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    renderCart([product._id]);
    await goToOrderForm(user);
    const ordersBefore = db.orders.length;

    await user.dblClick(sendOrderButton());

    await screen.findByRole('region', { name: 'Pedido registrado' });
    expect(db.orders).toHaveLength(ordersBefore + 1);
    expect(new Set(requests).size).toBe(1);
    await waitFor(() => expect(db.events.filter((event) => event.tipo === 'begin_checkout')).toHaveLength(1));
    expect(openSpy).toHaveBeenCalledTimes(1);
  });

  it('CP-05: el reintento manual tras un fallo de red reutiliza la Idempotency-Key y no repite begin_checkout', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    server.use(http.post('*/api/pedidos', () => HttpResponse.error(), { once: true }));
    renderCart([product._id]);
    await goToOrderForm(user);

    await user.click(sendOrderButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos enviar tu pedido/i);
    expect(requests).toHaveLength(1);

    await user.click(sendOrderButton());
    await screen.findByRole('region', { name: 'Pedido registrado' });
    expect(requests).toHaveLength(2);
    expect(requests[1]).toBe(requests[0]);
    await waitFor(() => expect(db.events.filter((event) => event.tipo === 'begin_checkout')).toHaveLength(1));
  });

  it('CP-05: si el servidor creó el pedido pero la respuesta se perdió, el reintento recupera ese pedido y no vacía el carrito', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    const requests = recordOrderRequests();
    const [createOrderHandler] = orderHandlers;
    server.use(
      http.post(
        '*/api/pedidos',
        async ({ request }) => {
          await createOrderHandler.resolver({ request, params: {}, cookies: {} });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );
    renderCart([product._id]);
    await goToOrderForm(user);
    const ordersBefore = db.orders.length;

    await user.click(sendOrderButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos enviar tu pedido/i);
    expect(db.orders).toHaveLength(ordersBefore + 1);

    await user.click(sendOrderButton());
    await screen.findByRole('region', { name: 'Pedido registrado' });
    expect(requests).toHaveLength(2);
    expect(requests[1]).toBe(requests[0]);
    expect(db.orders).toHaveLength(ordersBefore + 1);
    expect(openSpy).toHaveBeenCalledTimes(1);
  });

  it('el error de un envío anterior no reaparece al volver a abrir el formulario', async () => {
    const user = userEvent.setup();
    const [product] = availableProducts();
    server.use(http.post('*/api/pedidos', () => HttpResponse.error(), { once: true }));
    renderCart([product._id]);
    await goToOrderForm(user);
    await user.click(sendOrderButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos enviar tu pedido/i);

    await user.click(screen.getByRole('button', { name: 'Volver al carrito' }));
    await user.click(await screen.findByRole('button', { name: 'Confirmar' }));

    expect(screen.getByLabelText(/nombre/i)).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('RF-08: cuenta cada prenda retirada aunque no tenga ficha', async () => {
    renderCart(['prenda-inexistente-1', 'prenda-inexistente-2']);

    await waitFor(() => expect(announcement()).toHaveTextContent('2 prendas de tu carrito ya no están disponibles y las retiramos.'));
  });

  it('RF-08: nombra las prendas retiradas con ficha y suma las que no la tienen', async () => {
    const sold = db.products.find((product) => product.estado_stock === 'vendida');
    renderCart([sold._id, 'prenda-inexistente-1']);

    await waitFor(() => expect(announcement()).toHaveTextContent(`Ya no está disponible y la retiramos de tu carrito: ${sold.titulo}, otra prenda.`));
  });

  describe('recomendadas bajo lg: carrusel en loop de tarjetas iguales', () => {
    const recommendedCards = () => screen.getByRole('list', { name: 'Prendas que te pueden interesar' }).querySelectorAll(':scope > li');
    const slotOf = (card) => Number(card.style.getPropertyValue('--slot'));
    const slots = () => [...recommendedCards()].map(slotOf);
    const mockMedia = ({ belowLg = true, reducedMotion = false } = {}) => {
      window.matchMedia = (query) => ({
        matches: (query === '(width < 64rem)' && belowLg) || (query === '(prefers-reduced-motion: reduce)' && reducedMotion),
        addEventListener: () => {},
        removeEventListener: () => {},
      });
    };
    // direction -1: el pulgar va hacia la izquierda y entra la siguiente; 1: hacia la derecha y vuelve la anterior.
    const swipe = (direction) => {
      const list = recommendedCards()[0].parentElement;
      fireEvent.pointerDown(list, { clientX: 200 });
      fireEvent.pointerUp(list, { clientX: 200 + direction * 100 });
    };
    const renderCarousel = async () => {
      renderCart([]);
      await recommendedAddButtons();
      return recommendedCards().length;
    };
    // Con tres prendas la que sale por la izquierda vuelve a entrar por la derecha sin pasar por fuera de la vista.
    const renderThreeCards = () => {
      availableProducts()
        .filter((product) => product.destacado)
        .slice(3)
        .forEach((product) => {
          product.destacado = null;
        });
      return renderCarousel();
    };

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      Element.prototype.animate = vi.fn();
    });
    afterEach(() => {
      vi.useRealTimers();
      delete Element.prototype.animate;
      delete window.matchMedia;
    });

    it('muestra dos tarjetas del mismo tamaño y espera las demás fuera de la vista, sin destacar ninguna ni dejar huecos', async () => {
      mockMedia();
      const count = await renderCarousel();
      expect(count).toBeGreaterThan(2);

      expect(slots().filter((slot) => slot === 0 || slot === 1)).toHaveLength(2);
      const cardClasses = [...recommendedCards()].map((card) => card.className);
      expect(new Set(cardClasses).size).toBe(1);
      expect(recommendedCards()[0].parentElement).toHaveClass('overflow-x-clip');
    });

    // Correcciones del 15/12/2026 (captura «Así xd»): el carrusel lleva el indicador y cada tramo trae su prenda.
    it('muestra un indicador con un tramo por prenda que marca la que está primero y la trae al tocarlo', async () => {
      mockMedia();
      const count = await renderCarousel();
      const steps = within(screen.getByRole('group', { name: 'Elegir prenda' })).getAllByRole('button');
      expect(steps).toHaveLength(count);
      expect(steps[0]).toHaveAttribute('aria-pressed', 'true');

      fireEvent.click(steps[1]);
      expect(slotOf(recommendedCards()[1])).toBe(0);
      expect(steps[1]).toHaveAttribute('aria-pressed', 'true');
    });

    it('desde lg las recomendadas son una fila sin indicador', async () => {
      mockMedia({ belowLg: false });
      await renderCarousel();
      expect(screen.queryByRole('group', { name: 'Elegir prenda' })).not.toBeInTheDocument();
    });

    it('se queda quieto: no rota solo', async () => {
      mockMedia();
      await renderCarousel();
      const first = slots();

      act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
      expect(slots()).toEqual(first);
    });

    it('cada deslizamiento con el pulgar corre una tarjeta y al final vuelve a empezar (loop)', async () => {
      mockMedia();
      const count = await renderCarousel();
      const first = slots();

      swipe(-1);
      expect(slotOf(recommendedCards()[1])).toBe(0);
      for (let step = 1; step < count; step += 1) swipe(-1);
      expect(slots()).toEqual(first);
    });

    it('la tarjeta que da la vuelta y entra a la vista aparece con un fundido en vez de cruzar la pantalla', async () => {
      mockMedia();
      expect(await renderThreeCards()).toBe(3);
      const wrapping = recommendedCards()[2];
      expect(slotOf(wrapping)).toBe(-1);

      swipe(-1);
      expect(slotOf(wrapping)).toBe(1);
      expect(Element.prototype.animate.mock.contexts).toContain(wrapping);
      expect(Element.prototype.animate).toHaveBeenCalledWith(FADE_IN, expect.objectContaining({ duration: expect.any(Number) }));
    });

    it('se desliza con el dedo hacia la siguiente y hacia la anterior', async () => {
      mockMedia();
      await renderCarousel();
      swipe(-1);
      expect(slotOf(recommendedCards()[1])).toBe(0);

      swipe(1);
      expect(slotOf(recommendedCards()[0])).toBe(0);
    });

    it('con el teclado, la tarjeta enfocada fuera de la vista pasa a verse (WCAG 2.4.11)', async () => {
      mockMedia();
      const count = await renderCarousel();
      const hidden = recommendedCards()[count - 1];
      expect(slotOf(hidden)).toBe(-1);

      act(() => within(hidden).getByRole('button').focus());
      expect(slotOf(hidden)).toBe(0);
    });

    it('con movimiento reducido la tarjeta que da la vuelta entra sin fundido', async () => {
      mockMedia({ reducedMotion: true });
      await renderThreeCards();
      const wrapping = recommendedCards()[2];

      swipe(-1);
      expect(slotOf(wrapping)).toBe(1);
      expect(Element.prototype.animate).not.toHaveBeenCalled();
    });

    it('desde lg sigue la fila de cuatro columnas del wireframe, sin carrusel', async () => {
      mockMedia({ belowLg: false });
      await renderCarousel();
      const cards = recommendedCards();

      act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
      expect([...cards].every((card) => card.style.getPropertyValue('--slot') === '')).toBe(true);
      expect(cards[0].parentElement).toHaveClass('grid-cols-2', 'lg:grid-cols-4');
      expect(cards[0].parentElement).not.toHaveClass('overflow-x-clip');
    });
  });

  describe('atribución del pedido a GA4 (RF-25, RNF-07)', () => {
    afterEach(() => {
      resetGa4();
      sessionStorage.clear();
      window.history.replaceState(null, '', '/');
    });

    it('con el aviso aceptado el pedido lleva el client_id de GA4 y la campaña, y begin_checkout va con currency, value e items', async () => {
      const user = userEvent.setup();
      const [product] = availableProducts();
      window.history.replaceState(null, '', '/?utm_source=instagram&utm_campaign=primavera');
      acceptGa4();
      answerClientIdRequest('111111111.222222222');
      renderCart([product._id]);

      await goToOrderForm(user);
      await user.click(sendOrderButton());

      await screen.findByRole('region', { name: 'Pedido registrado' });
      expect(db.orders.at(-1)).toMatchObject({
        ga_client_id: '111111111.222222222',
        origen_utm: { source: 'instagram', campaign: 'primavera' },
      });
      expect(gaEvent('begin_checkout')).toEqual({
        currency: env.currencyCode,
        value: product.precio,
        items: [{ item_id: product.sku, item_name: product.titulo, price: product.precio }],
        campaign_source: 'instagram',
        campaign_name: 'primavera',
      });
    });

    it('sin el aviso aceptado el pedido sale sin client_id de GA4', async () => {
      const user = userEvent.setup();
      const [product] = availableProducts();
      renderCart([product._id]);

      await goToOrderForm(user);
      await user.click(sendOrderButton());

      await screen.findByRole('region', { name: 'Pedido registrado' });
      expect(db.orders.at(-1)).toMatchObject({ ga_client_id: null, origen_utm: null });
    });
  });
});
