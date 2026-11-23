import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { formatPrice } from '@/lib/money';
import { db } from '@/mocks/db';
import { getReport } from '@/services/adminService';
import { ReportsExplorer } from './ReportsExplorer';
import { captureDownload, plain, renderWithToast, withAdminSessionAt } from './testUtils';

withAdminSessionAt('2026-11-22T12:00:00Z');

const OCTOBER = { desde: '2026-10-01', hasta: '2026-10-31' };
const summaryValue = async (label) => {
  const term = await screen.findByText(label, { selector: 'dt' });
  return term.nextElementSibling.textContent;
};
const setOctober = () => {
  fireEvent.change(screen.getByLabelText('Desde'), { target: { value: OCTOBER.desde } });
  fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: OCTOBER.hasta } });
};
const totalOf = (report) => report.resumen.find((item) => item.clave === 'total').valor;

describe('Explorador de reportes (RF-21)', () => {
  it('muestra el reporte de ventas del rango elegido', async () => {
    renderWithToast(<ReportsExplorer />);
    expect(screen.getByRole('combobox', { name: 'Reporte' })).toHaveDisplayValue('Ventas');
    setOctober();
    const expected = plain(formatPrice(totalOf(await getReport('ventas', OCTOBER))));
    await waitFor(async () => expect(plain(await summaryValue('Total vendido'))).toBe(expected));
  });

  it('filtra por estilo con las opciones del catálogo', async () => {
    const user = userEvent.setup();
    renderWithToast(<ReportsExplorer />);
    setOctober();
    const style = db.styles.find((item) => item.slug === db.products.find((product) => product.sku === 'VTZ-0029').estilo);
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Estilo' }), style.nombre);
    const expected = plain(formatPrice(totalOf(await getReport('ventas', { ...OCTOBER, estilo: style.slug }))));
    await waitFor(async () => expect(plain(await summaryValue('Total vendido'))).toBe(expected));
  });

  it('cambia a otro reporte y muestra sus columnas', async () => {
    const user = userEvent.setup();
    renderWithToast(<ReportsExplorer />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Reporte' }), 'Antigüedad del inventario');
    const table = await screen.findByRole('table', { name: 'Antigüedad del inventario' });
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toContain('SKU');
  });

  it('exporta el reporte en CSV con el período en el nombre', async () => {
    const user = userEvent.setup();
    const download = captureDownload();
    renderWithToast(<ReportsExplorer />);
    setOctober();
    await screen.findByText('Total vendido', { selector: 'dt' });
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    await waitFor(() => expect(download.filename).toBe('ventas-2026-10-01_2026-10-31.csv'));
    expect(download.blob.type).toMatch(/^text\/csv/);
  });
});
