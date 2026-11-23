import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { OrdersInbox } from './OrdersInbox';
import { renderWithToast, withAdminSessionAt } from './testUtils';

withAdminSessionAt('2026-11-22T12:00:00Z');

const findOrderRow = (code) => screen.findByRole('row', { name: new RegExp(code) });

describe('Bandeja de pedidos (RF-18)', () => {
  it('filtra por estado', async () => {
    const user = userEvent.setup();
    renderWithToast(<OrdersInbox />);
    await findOrderRow('ORD-2026-807');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Estado' }), 'Pendiente');
    await waitFor(() => expect(screen.queryByRole('row', { name: /ORD-2026-807/ })).not.toBeInTheDocument());
    expect(screen.getByRole('row', { name: /ORD-2026-814/ })).toHaveTextContent('Pendiente');
  });

  it('cambia el estado solo a los siguientes permitidos y lo agrega al historial', async () => {
    const user = userEvent.setup();
    renderWithToast(<OrdersInbox />);
    const row = await findOrderRow('ORD-2026-813');
    expect(within(row).queryByRole('button', { name: 'Pasar ORD-2026-813 a Entregado' })).not.toBeInTheDocument();
    await user.click(within(row).getByRole('button', { name: 'Pasar ORD-2026-813 a Confirmado' }));
    await waitFor(() => expect(screen.getByRole('row', { name: /ORD-2026-813/ })).toHaveTextContent('Confirmado'));
    await user.click(within(screen.getByRole('row', { name: /ORD-2026-813/ })).getByText('Historial'));
    expect(within(screen.getByRole('row', { name: /ORD-2026-813/ })).getByRole('list', { name: 'Historial de ORD-2026-813' })).toHaveTextContent('Confirmado');
  });

  it('el control del historial mide al menos 44 px de alto para el dedo', async () => {
    renderWithToast(<OrdersInbox />);
    const row = await findOrderRow('ORD-2026-813');
    expect(within(row).getByText('Historial')).toHaveClass('min-h-11');
  });

  it('el control del historial conserva el triángulo de despliegue', async () => {
    renderWithToast(<OrdersInbox />);
    const row = await findOrderRow('ORD-2026-813');
    // Un summary con display flex deja de ser list-item y el navegador ya no pinta su marcador.
    expect(within(row).getByText('Historial')).not.toHaveClass('flex');
  });

  it('pide confirmación antes de cancelar', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithToast(<OrdersInbox />);
    await user.click(within(await findOrderRow('ORD-2026-814')).getByRole('button', { name: 'Pasar ORD-2026-814 a Cancelado' }));
    expect(window.confirm).toHaveBeenCalled();
    expect(db.orders.find((order) => order.codigo_orden === 'ORD-2026-814').estado_flujo).toBe('pendiente');
  });

  it('ante un 409 avisa con el mensaje del servidor y recarga la bandeja', async () => {
    const user = userEvent.setup();
    renderWithToast(<OrdersInbox />);
    const row = await findOrderRow('ORD-2026-813');
    db.orders.find((order) => order.codigo_orden === 'ORD-2026-813').estado_flujo = 'cancelado';
    await user.click(within(row).getByRole('button', { name: 'Pasar ORD-2026-813 a Confirmado' }));
    expect(await screen.findByText('El pedido no puede pasar de cancelado a confirmado')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('row', { name: /ORD-2026-813/ })).toHaveTextContent('Cancelado'));
  });

  it('extiende la reserva de un pedido pendiente', async () => {
    const user = userEvent.setup();
    renderWithToast(<OrdersInbox />);
    expect(within(await findOrderRow('ORD-2026-807')).queryByRole('button', { name: /Extender reserva/ })).not.toBeInTheDocument();
    await user.click(within(await findOrderRow('ORD-2026-813')).getByRole('button', { name: 'Extender reserva de ORD-2026-813' }));
    expect(await screen.findByText(/Reserva de ORD-2026-813 extendida hasta/)).toBeInTheDocument();
  });

  it('abre la ficha del cliente con pedidos, origen y segmento (RF-19)', async () => {
    const user = userEvent.setup();
    renderWithToast(<OrdersInbox />);
    await user.click(within(await findOrderRow('ORD-2026-813')).getByRole('button', { name: 'Diego Vargas' }));
    const card = await screen.findByRole('dialog', { name: 'Diego Vargas' });
    await waitFor(() => expect(card).toHaveTextContent('Nuevo'));
    expect(card).toHaveTextContent('tiktok');
    expect(within(card).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('ORD-2026-813'),
      expect.stringContaining('ORD-2026-801'),
    ]);
  });
});
