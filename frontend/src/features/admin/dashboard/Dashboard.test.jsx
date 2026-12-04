import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { addPhoto } from '@/test/productPhotos';
import { expectWireframePlacement } from '@/test/wireframeDialog';
import { RequireRole } from '../shell/RequireRole';
import Dashboard from './Dashboard';

const API = 'http://localhost';

async function renderDashboard() {
  await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword }),
  });
  render(
    <AuthProvider>
      <MemoryRouter>
        <RequireRole>
          <Dashboard />
        </RequireRole>
      </MemoryRouter>
    </AuthProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: '¡Hola, Administrador!' });
}

const kpi = (label) => screen.getByRole('group', { name: label });

beforeEach(() => {
  // Solo se fija la fecha: el periodo «Últimos 30 días» cae en 2026-10-23 a 2026-11-22.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-22T00:00:00.000Z'));
});

afterEach(async () => {
  vi.useRealTimers();
  await fetch(`${API}/api/auth/logout`, { method: 'POST' });
});

describe('Dashboard (P-09, RF-27)', () => {
  it('muestra los tres KPI del wireframe: ventas totales, promedio y mejor período', async () => {
    await renderDashboard();
    const sales = await screen.findByRole('group', { name: 'Ventas totales' });
    expect(within(sales).getByText('Bs 280')).toBeInTheDocument();
    expect(within(sales).getByText('Total de los últimos 30 días')).toBeInTheDocument();
    expect(within(kpi('Promedio por período')).getByText('Bs 56')).toBeInTheDocument();
    expect(within(kpi('Promedio por período')).getByText('5 períodos de los últimos 30 días')).toBeInTheDocument();
    expect(within(kpi('Mejor período')).getByText('Bs 180')).toBeInTheDocument();
    expect(within(kpi('Mejor período')).getByText(/· 64,3\s?% del total$/)).toBeInTheDocument();
    expect(screen.getAllByRole('group')).toHaveLength(3);
  });

  it('vuelve a pedir los KPI al cambiar el periodo', async () => {
    await renderDashboard();
    await screen.findByRole('group', { name: 'Ventas totales' });
    await userEvent.selectOptions(screen.getByLabelText('Periodo del resumen'), 'Últimos 7 días');
    const sales = await screen.findByRole('group', { name: 'Ventas totales' });
    expect(await within(sales).findByText('Bs 0')).toBeInTheDocument();
  });

  it('rotula los KPI y el gráfico con el periodo elegido', async () => {
    await renderDashboard();
    await screen.findByRole('group', { name: 'Ventas totales' });
    await userEvent.selectOptions(screen.getByLabelText('Periodo del resumen'), 'Últimos 90 días');
    const sales = await screen.findByRole('group', { name: 'Ventas totales' });
    expect(await within(sales).findByText('Total de los últimos 90 días')).toBeInTheDocument();
    expect(within(kpi('Promedio por período')).getByText(/de los últimos 90 días$/)).toBeInTheDocument();
    expect(screen.getByText(/^Ventas semanales durante los últimos 90 días/)).toBeInTheDocument();
  });

  it('presenta las ventas semanales y el inventario como texto accesible', async () => {
    await renderDashboard();
    const table = await screen.findByRole('table', { name: /Ventas por semana/ });
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    expect(within(table).getByText('Bs 180')).toBeInTheDocument();
    const inventory = screen.getByRole('list', { name: 'Distribución del inventario' });
    expect(within(inventory).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^Disponibles22 · 63\s?%$/),
      expect.stringMatching(/^Agotados13 · 37\s?%$/),
    ]);
    expect(screen.getByText('35 productos en total')).toBeInTheDocument();
  });

  it('la dona usa la lógica de Finanzas con los anillos de «01 · Inicio»: remate redondo y el gris más delgado debajo', async () => {
    await renderDashboard();
    const region = await screen.findByRole('region', { name: 'Distribución del inventario' });
    const arcs = [...region.querySelectorAll('svg circle')];
    expect(arcs.map((arc) => [arc.dataset.segment, arc.getAttribute('r'), arc.getAttribute('stroke-width')])).toEqual([
      ['agotados', '78', '18.5'],
      ['disponibles', '75', '25'],
    ]);
    arcs.forEach((arc) => expect(arc).toHaveAttribute('stroke-linecap', 'round'));
    expect(within(region).getByText('Disponibles', { selector: 'p > span' }).nextElementSibling).toHaveTextContent(/^22$/);
    expect(within(region).queryByText(/Reservad/)).toBeNull();
  });

  it('desde lg el gráfico de ventas y la dona reparten el ancho en la proporción 729 : 310 del wireframe', async () => {
    await renderDashboard();
    const inventory = await screen.findByRole('list', { name: 'Distribución del inventario' });
    expect(inventory.closest('section').parentElement).toHaveClass('lg:grid-cols-[729fr_310fr]', 'lg:gap-16');
  });

  it('mientras carga muestra una sola línea de texto, sin bloques de esqueleto', async () => {
    server.use(http.get(apiPath('/api/admin/dashboard'), () => delay('infinite'), { once: true }));
    await renderDashboard();
    expect(screen.getByRole('status')).toHaveTextContent(/^Cargando el resumen…$/);
    expect(screen.getByRole('status').children).toHaveLength(0);
  });

  it('avisa del error en una línea y permite reintentar', async () => {
    server.use(http.get(apiPath('/api/admin/dashboard'), () => errorResponse(503, 'NO_DISPONIBLE', 'Servicio no disponible'), { once: true }));
    await renderDashboard();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se pudo cargar el resumen');
    await userEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('group', { name: 'Ventas totales' })).toBeInTheDocument();
  });

  it('ofrece la vista en vivo de la tienda y los accesos rápidos del panel', async () => {
    await renderDashboard();
    expect(screen.getByTitle('Vista en vivo de la tienda')).toHaveAttribute('src', '/');
    expect(screen.getByRole('link', { name: /Abrir/ })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: 'Editar mi página' })).toHaveAttribute('href', '/admin/mi-pagina');
    expect(screen.getByRole('link', { name: 'Consultar finanzas' })).toHaveAttribute('href', '/admin/finanzas');
    expect(screen.getByRole('link', { name: 'Gestionar redes' })).toHaveAttribute('href', '/admin/redes-sociales');
  });

  it('«Añadir producto» abre el alta de prenda sobre Inicio y la guarda sin salir (wireframe 01 · Añadir producto)', async () => {
    const user = userEvent.setup();
    await renderDashboard();
    await user.click(screen.getByRole('button', { name: 'Añadir producto' }));
    const form = within(await screen.findByRole('dialog', { name: 'Añadir prenda' }));
    expectWireframePlacement(screen.getByRole('dialog', { name: 'Añadir prenda' }), { left: 387, right: 204, height: 780 });
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Short desde Inicio');
    await user.click(form.getByRole('button', { name: 'Categoría' }));
    await user.click(form.getByRole('radio', { name: db.types[0].nombre }));
    await user.click(form.getByRole('button', { name: 'Colección' }));
    await user.click(form.getByRole('radio', { name: db.collections[0].nombre }));
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '90');
    await addPhoto(user, form);
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.products.at(-1)).toMatchObject({ titulo: 'Short desde Inicio', estado_publicacion: 'publicada' });
    expect(screen.getByRole('heading', { level: 1, name: '¡Hola, Administrador!' })).toBeInTheDocument();
  });

  it('el alta desde Inicio conserva el foco y lo escrito cuando llega el resumen', async () => {
    let releaseSummary;
    const summaryGate = new Promise((resolve) => {
      releaseSummary = resolve;
    });
    // Sin respuesta propia, MSW pasa al handler del mock cuando se libera la puerta.
    server.use(http.get(apiPath('/api/admin/dashboard'), () => summaryGate, { once: true }));
    const user = userEvent.setup();
    await renderDashboard();
    await user.click(screen.getByRole('button', { name: 'Añadir producto' }));
    const name = within(await screen.findByRole('dialog', { name: 'Añadir prenda' })).getByRole('textbox', { name: 'Nombre de la prenda' });
    await user.type(name, 'Chaq');
    releaseSummary();
    await screen.findByRole('group', { name: 'Ventas totales' });
    await user.keyboard('ueta');
    expect(name).toHaveFocus();
    expect(name).toHaveValue('Chaqueta');
  });

  it('tras guardar desde Inicio vuelve a pedir la distribución del inventario', async () => {
    const user = userEvent.setup();
    await renderDashboard();
    expect(await screen.findByText(`${db.products.length} productos en total`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Añadir producto' }));
    const form = within(await screen.findByRole('dialog', { name: 'Añadir prenda' }));
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), 'Short desde Inicio');
    await user.click(form.getByRole('button', { name: 'Categoría' }));
    await user.click(form.getByRole('radio', { name: db.types[0].nombre }));
    await user.click(form.getByRole('button', { name: 'Colección' }));
    await user.click(form.getByRole('radio', { name: db.collections[0].nombre }));
    await user.type(form.getByRole('spinbutton', { name: 'Precio de venta' }), '90');
    await addPhoto(user, form);
    await user.click(form.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText(`${db.products.length} productos en total`)).toBeInTheDocument();
  });

  it('el alta desde Inicio conserva el formulario y su borrador si falla la recarga de categorías', async () => {
    const user = userEvent.setup();
    await renderDashboard();
    await user.click(screen.getByRole('button', { name: 'Añadir producto' }));
    const draftName = 'Chaqueta en borrador';
    const form = within(await screen.findByRole('dialog', { name: 'Añadir prenda' }));
    await user.type(form.getByRole('textbox', { name: 'Nombre de la prenda' }), draftName);
    await user.click(form.getByRole('button', { name: '+ Añadir colección' }));
    const modal = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    await user.type(modal.getByRole('textbox', { name: 'Nombre de visualización' }), 'Gorras');
    server.use(http.get(apiPath('/api/admin/tipos'), () => errorResponse(503, 'SERVICIO_NO_DISPONIBLE', 'Servicio no disponible')));
    await user.click(modal.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText(/No se pudieron cargar las categorías/)).toBeInTheDocument();
    const keptForm = within(screen.getByRole('dialog', { name: 'Añadir prenda' }));
    expect(keptForm.getByRole('textbox', { name: 'Nombre de la prenda' })).toHaveValue(draftName);
  });

  it('mientras cargan las categorías del alta lo dice en una línea', async () => {
    server.use(http.get(apiPath('/api/admin/tipos'), () => delay('infinite'), { once: true }));
    const user = userEvent.setup();
    await renderDashboard();
    await screen.findByRole('group', { name: 'Ventas totales' });
    await user.click(screen.getByRole('button', { name: 'Añadir producto' }));
    expect(screen.getByRole('status')).toHaveTextContent(/^Cargando categorías…$/);
  });
});
