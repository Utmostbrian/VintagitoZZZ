import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { SalesImport } from './SalesImport';
import { renderWithToast, withAdminSessionAt } from './testUtils';

withAdminSessionAt('2026-11-22T12:00:00Z');

const csvFile = (lines) => new File([lines.join('\n')], 'ventas.csv', { type: 'text/csv' });

async function importFile(user, file) {
  const form = screen.getByRole('form', { name: 'Importar ventas' });
  await user.upload(within(form).getByLabelText('Archivo CSV'), file);
  await user.click(within(form).getByRole('button', { name: 'Importar' }));
}

describe('Importación de ventas históricas (RF-22)', () => {
  it('informa cuántas filas se importaron y el error de cada fila rechazada', async () => {
    const user = userEvent.setup();
    const ordersBefore = db.orders.length;
    renderWithToast(<SalesImport />);
    await importFile(
      user,
      csvFile([
        'fecha;titulo;estilo;tipo;precio;costo',
        '2026-09-10;Chaqueta vieja;streetwear;camisetas;60;20',
        '2026-09-11;Sin precio;streetwear;camisetas;;',
        '2026-09-12;Gorra;inexistente;camisetas;30;',
      ]),
    );
    expect(await screen.findByText('1 venta importada')).toBeInTheDocument();
    const failed = screen.getByRole('list', { name: 'Filas rechazadas' });
    expect(within(failed).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Fila 3: Precio inválido', 'Fila 4: Estilo desconocido']);
    expect(db.orders).toHaveLength(ordersBefore + 1);
  });

  it('lista las columnas obligatorias que faltan', async () => {
    const user = userEvent.setup();
    renderWithToast(<SalesImport />);
    await importFile(user, csvFile(['fecha,titulo', '2026-09-10,Algo']));
    expect(await screen.findByRole('alert')).toHaveTextContent('Faltan columnas obligatorias: estilo, tipo, precio');
  });
});
