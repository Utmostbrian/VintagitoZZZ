import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderPublicPage } from '@/features/landing/testUtils';
import UiKitPage from './UiKitPage';

describe('UiKitPage (/dev/ui-kit, TRD §2)', () => {
  it('muestra los estados de stock de la tarjeta de prenda', async () => {
    renderPublicPage(<UiKitPage />, '/dev/ui-kit');
    const cards = await screen.findByRole('region', { name: 'Tarjeta de prenda' });
    for (const label of ['Disponible', 'Reservada', 'Vendida']) {
      expect(await within(cards).findByText(label)).toBeInTheDocument();
    }
  });

  it('abre y cierra el modal de ejemplo con teclado', async () => {
    const user = userEvent.setup();
    renderPublicPage(<UiKitPage />, '/dev/ui-kit');
    await user.click(await screen.findByRole('button', { name: 'Abrir modal' }));
    expect(screen.getByRole('dialog', { name: 'Modal de ejemplo' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
