import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { formatPrice } from '@/lib/money';
import { getReport } from '@/services/adminService';
import Finance from './Finance';
import { formatChange } from './financePeriods';
import { captureDownload, plain, renderWithToast, withAdminSessionAt } from './testUtils';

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
    renderWithToast(<Finance />);
    expect(screen.getByRole('heading', { level: 1, name: 'Finanzas' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveDisplayValue('Últimos 30 días');
    await waitFor(() => expectKpisFor({ desde: '2026-10-24', hasta: '2026-11-22' }));
  });

  it('recalcula los KPIs al elegir otro período', async () => {
    const user = userEvent.setup();
    renderWithToast(<Finance />);
    await screen.findByRole('list', { name: 'Indicadores del período' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Período' }), 'Últimos 7 días');
    await waitFor(() => expectKpisFor({ desde: '2026-11-16', hasta: '2026-11-22' }));
  });

  it('grafica la evolución semanal y reparte los gastos por categoría', async () => {
    const report = await getReport('finanzas', { desde: '2026-10-24', hasta: '2026-11-22' });
    renderWithToast(<Finance />);
    expect(await screen.findByRole('heading', { name: 'Evolución de ingresos y gastos' })).toBeInTheDocument();
    const weeks = within(screen.getByRole('table', { name: 'Totales semanales' })).getAllByRole('row');
    expect(weeks).toHaveLength(report.serie.length + 1);
    const donut = screen.getByRole('region', { name: 'Gastos por categoría' });
    expect(donut).toHaveTextContent(plain(formatPrice(report.kpis.gastos.valor)));
    report.gastos_por_categoria.forEach(({ categoria }) => expect(donut).toHaveTextContent(categoria));
  });

  it('lista el último mes cerrado en tres tramos con sus totales', async () => {
    const firstThird = await getReport('finanzas', { desde: '2026-10-01', hasta: '2026-10-10' });
    renderWithToast(<Finance />);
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
    renderWithToast(<Finance />);
    await user.click(await screen.findByRole('button', { name: 'Exportar CSV del 01–10 oct 2026' }));
    await waitFor(() => expect(download.filename).toBe('finanzas-2026-10-01_2026-10-10.csv'));
    expect(download.blob.type).toContain('text/csv');
  });

  it('exporta el tramo a PDF con el diálogo de impresión', async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderWithToast(<Finance />);
    await user.click(await screen.findByRole('button', { name: 'Exportar PDF del 11–20 oct 2026' }));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('heading', { name: 'Reporte financiero 11–20 oct 2026' })).toBeInTheDocument();
  });

  it('usa texto con contraste AA sobre el lienzo canvas en la bajada y las cabeceras de tabla', async () => {
    renderWithToast(<Finance />);
    expect(screen.getByText('Consulta el rendimiento financiero de tu tienda.')).toHaveClass('text-strong');
    await waitFor(() => expect(document.querySelectorAll('thead.bg-canvas').length).toBeGreaterThanOrEqual(2));
    document.querySelectorAll('thead.bg-canvas').forEach((head) => expect(head).toHaveClass('text-strong'));
  });

  it('usa texto con contraste AA sobre el lienzo canvas en las etiquetas de los KPI y el «Total» de la dona', async () => {
    renderWithToast(<Finance />);
    const kpis = within(await screen.findByRole('list', { name: 'Indicadores del período' }));
    ['Ingresos', 'Gastos', 'Ganancia neta', 'Pedidos'].forEach((label) => expect(kpis.getByText(label)).toHaveClass('text-strong'));
    expect(within(screen.getByRole('region', { name: 'Gastos por categoría' })).getByText('Total')).toHaveClass('text-strong');
  });

  it('reúne pedidos, documentos, reportes e importación bajo los reportes financieros', async () => {
    renderWithToast(<Finance />);
    const regions = ['Reportes financieros', 'Pedidos', 'Documentos', 'Reportes', 'Importar ventas'];
    regions.forEach((name) => expect(screen.getByRole('region', { name })).toBeInTheDocument());
    await screen.findByRole('list', { name: 'Indicadores del período' });
  });
});
