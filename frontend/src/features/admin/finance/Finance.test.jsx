import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { formatPrice } from '@/lib/money';
import { apiPath } from '@/mocks/http';
import { server } from '@/mocks/server';
import { getReport } from '@/services/adminService';
import Finance from './Finance';
import { formatChange } from './financePeriods';
import { captureDownload, plain, withAdminSessionAt } from './testUtils';

const KPI_KEYS = ['ingresos', 'gastos', 'ganancia_neta', 'pedidos'];

withAdminSessionAt('2026-11-22T12:00:00Z');

async function expectKpisFor(range) {
  const { kpis } = await getReport('finanzas', range);
  const items = within(await screen.findByRole('list', { name: 'Indicadores del período' })).getAllByRole('listitem');
  KPI_KEYS.forEach((key, index) => {
    const { valor, anterior } = kpis[key];
    const value = key === 'pedidos' ? String(valor) : plain(formatPrice(valor));
    expect(items[index]).toHaveTextContent(value);
    expect(items[index]).toHaveTextContent(formatChange(valor, anterior));
  });
}

describe('P-11 Finanzas', () => {
  it('muestra los KPIs de los últimos 30 días con su variación', async () => {
    render(<Finance />);
    expect(screen.getByRole('heading', { level: 1, name: 'Finanzas' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveDisplayValue('Últimos 30 días');
    await waitFor(() => expectKpisFor({ desde: '2026-10-24', hasta: '2026-11-22' }));
  });

  it('recalcula los KPIs al elegir otro período', async () => {
    const user = userEvent.setup();
    render(<Finance />);
    await screen.findByRole('list', { name: 'Indicadores del período' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'Últimos 7 días');
    await waitFor(() => expectKpisFor({ desde: '2026-11-16', hasta: '2026-11-22' }));
  });

  it('grafica la evolución semanal y reparte los gastos por categoría', async () => {
    const report = await getReport('finanzas', { desde: '2026-10-24', hasta: '2026-11-22' });
    render(<Finance />);
    expect(await screen.findByRole('heading', { name: 'Evolución de ingresos y gastos' })).toBeInTheDocument();
    const weeks = within(screen.getByRole('table', { name: 'Totales semanales' })).getAllByRole('row');
    expect(weeks).toHaveLength(report.serie.length + 1);
    const donut = screen.getByRole('region', { name: 'Gastos por categoría' });
    expect(donut).toHaveTextContent(plain(formatPrice(report.kpis.gastos.valor)));
    report.gastos_por_categoria.forEach(({ categoria }) => expect(donut).toHaveTextContent(categoria));
  });

  it('desde xl la evolución, la dona y los reportes reparten el ancho en las proporciones del wireframe', async () => {
    render(<Finance />);
    const donut = await screen.findByRole('region', { name: 'Gastos por categoría' });
    expect(donut.parentElement).toHaveClass('xl:grid-cols-[744fr_376fr]', 'gap-8');
    expect(within(donut).getByRole('list')).toHaveClass('xl:grid-cols-[9px_153fr_66fr_auto]');
    const reports = screen.getByRole('region', { name: 'Reportes financieros' });
    await within(reports).findAllByRole('cell');
    const widths = within(reports)
      .getAllByRole('columnheader')
      .map((header) => header.className.match(/(?:^| )(w-\[\S+\])/)?.[1]);
    expect(widths).toEqual([
      'w-[calc(300/1104*100%)]',
      'w-[calc(140/1104*100%)]',
      'w-[calc(140/1104*100%)]',
      'w-[calc(140/1104*100%)]',
      'w-[calc(109/1104*100%)]',
      undefined,
    ]);
  });

  it('lista el último mes cerrado en tres tramos con sus totales', async () => {
    const firstThird = await getReport('finanzas', { desde: '2026-10-01', hasta: '2026-10-10' });
    render(<Finance />);
    const reports = screen.getByRole('region', { name: 'Reportes financieros' });
    expect(within(reports).getByRole('combobox', { name: 'Mes' })).toHaveDisplayValue('Octubre 2026');
    const rows = await within(reports).findAllByRole('row');
    expect(rows.slice(1).map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      '01–10 oct 2026',
      '11–20 oct 2026',
      '21–31 oct 2026',
    ]);
    expect(rows[1]).toHaveTextContent(plain(formatPrice(firstThird.kpis.ganancia_neta.valor)));
  });

  it('exporta el tramo a CSV con el nombre del período', async () => {
    const user = userEvent.setup();
    const download = captureDownload();
    render(<Finance />);
    await user.click(await screen.findByRole('button', { name: 'Exportar CSV del 01–10 oct 2026' }));
    await waitFor(() => expect(download.filename).toBe('finanzas-2026-10-01_2026-10-10.csv'));
    expect(download.blob.type).toContain('text/csv');
  });

  it('exporta el tramo a PDF con el diálogo de impresión', async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<Finance />);
    await user.click(await screen.findByRole('button', { name: 'Exportar PDF del 11–20 oct 2026' }));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('heading', { name: 'Reporte financiero 11–20 oct 2026' })).toBeInTheDocument();
  });

  it('usa texto con contraste AA sobre el lienzo canvas en la bajada y las cabeceras de tabla', async () => {
    render(<Finance />);
    expect(screen.getByText('Consulta el rendimiento financiero de tu tienda.')).toHaveClass('text-strong');
    const reports = screen.getByRole('region', { name: 'Reportes financieros' });
    const head = (await within(reports).findByRole('table')).querySelector('thead');
    expect(head).toHaveClass('text-strong');
    within(head).getAllByRole('columnheader').forEach((cell) => expect(cell).toHaveClass('bg-canvas'));
  });

  it('usa texto con contraste AA sobre el lienzo canvas en las etiquetas de los KPI y el «Total» de la dona', async () => {
    render(<Finance />);
    const kpis = within(await screen.findByRole('list', { name: 'Indicadores del período' }));
    ['Ingresos', 'Gastos', 'Ganancia neta', 'Pedidos'].forEach((label) => expect(kpis.getByText(label)).toHaveClass('text-strong'));
    expect(within(screen.getByRole('region', { name: 'Gastos por categoría' })).getByText('Total')).toHaveClass('text-strong');
  });

  it('pinta los KPI con los íconos de los assets y la tipografía del wireframe, sin trazados propios', async () => {
    render(<Finance />);
    const list = await screen.findByRole('list', { name: 'Indicadores del período' });
    const items = within(list).getAllByRole('listitem');
    expect(list.querySelector('svg')).toBeNull();
    expect(items.map((item) => item.firstElementChild.style.maskImage)).toEqual(
      ['trending-up-kpi', 'trending-down-kpi', 'alcancia', 'bag-kpi'].map((name) => `url(/assets/icons/${name}.svg)`),
    );
    expect(items[0].lastElementChild).toHaveClass('pt-[5.5px]');
    const [label, value, note] = items[0].lastElementChild.children;
    expect(label).toHaveClass('text-[13px]', 'uppercase', 'text-strong');
    expect(label).not.toHaveClass('font-medium');
    expect(value).toHaveClass('mt-[5px]', 'text-[28px]', 'font-semibold', 'text-ink');
    expect(note).toHaveClass('mt-[5.5px]', 'text-[11.25px]', 'text-ink');
  });

  it('muestra solo lo que dibuja el wireframe: sin pedidos, documentos, reportes sueltos ni importación', async () => {
    render(<Finance />);
    await screen.findByRole('list', { name: 'Indicadores del período' });
    ['Pedidos', 'Documentos', 'Reportes', 'Importar ventas'].forEach((name) =>
      expect(screen.queryByRole('region', { name })).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Historial')).not.toBeInTheDocument();
  });

  it('carga con una línea de texto, sin esqueletos animados', async () => {
    render(<Finance />);
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
    expect(document.querySelector('.animate-pulse')).toBeNull();
    await screen.findByRole('list', { name: 'Indicadores del período' });
  });

  it('informa el fallo en una línea, sin botón ni ventana emergente', async () => {
    server.use(http.get(apiPath('/api/admin/reportes/:type'), () => HttpResponse.json({ error: 'Servicio caído' }, { status: 500 })));
    render(<Finance />);
    const alerts = await screen.findAllByRole('alert');
    alerts.forEach((alert) => expect(within(alert).queryByRole('button')).not.toBeInTheDocument());
  });

  it('avisa en línea, dentro de los reportes, si falla la exportación a CSV', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(apiPath('/api/admin/reportes/:type'), ({ request }) =>
        new URL(request.url).searchParams.get('formato') === 'csv'
          ? HttpResponse.json({ error: 'No se pudo exportar' }, { status: 500 })
          : undefined,
      ),
    );
    render(<Finance />);
    await user.click(await screen.findByRole('button', { name: 'Exportar CSV del 01–10 oct 2026' }));
    const reports = screen.getByRole('region', { name: 'Reportes financieros' });
    expect(await within(reports).findByRole('alert')).toHaveTextContent(/./);
  });

  it('dibuja la dona con la categoría mayor encima en negro y la leyenda de mayor a menor', async () => {
    const report = await getReport('finanzas', { desde: '2026-10-24', hasta: '2026-11-22' });
    render(<Finance />);
    const donut = await screen.findByRole('region', { name: 'Gastos por categoría' });
    const arcs = donut.querySelectorAll('svg [data-segment]');
    expect(arcs).toHaveLength(report.gastos_por_categoria.length);
    expect(arcs[arcs.length - 1]).toHaveAttribute('data-segment', report.gastos_por_categoria[0].categoria);
    expect(arcs[arcs.length - 1]).toHaveClass('stroke-ink');
    // Radio y trazo de cada anillo medidos en «05 · Finanzas», del primer tramo al tercero.
    expect([...arcs].reverse().map((arc) => [arc.getAttribute('r'), arc.getAttribute('stroke-width')])).toEqual([
      ['111.4', '32'],
      ['111', '25.5'],
      ['113.4', '18'],
    ]);
    const names = within(donut).getAllByRole('listitem').map((item) => item.querySelector('[data-legend-name]'));
    expect(names.map((name) => name.textContent)).toEqual(report.gastos_por_categoria.map(({ categoria }) => categoria));
    names.forEach((name) => expect(name).toHaveClass('text-strong'));
  });
});
