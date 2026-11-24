import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { stubExitAnimation } from '@/test/exitAnimation';
import { usePresence } from './usePresence';

function Panel({ open }) {
  const { mounted, presenceProps } = usePresence(open);
  return mounted ? <div role="note" {...presenceProps} /> : null;
}

describe('usePresence', () => {
  it('monta al abrir, sin marca de salida', () => {
    const { rerender } = render(<Panel open={false} />);
    expect(screen.queryByRole('note')).toBeNull();
    rerender(<Panel open />);
    expect(screen.getByRole('note')).not.toHaveAttribute('data-closing');
    expect(screen.getByRole('note')).not.toHaveAttribute('inert');
  });

  it('al cerrar deja el elemento montado e inerte hasta que termina su transición de salida', async () => {
    const exit = stubExitAnimation();
    const { rerender } = render(<Panel open />);
    rerender(<Panel open={false} />);
    const panel = screen.getByRole('note');
    expect(panel).toHaveAttribute('data-closing');
    expect(panel).toHaveAttribute('inert');
    await exit.finish();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('si vuelve a abrirse durante la salida sigue montado y pierde la marca de salida', async () => {
    const exit = stubExitAnimation();
    const { rerender } = render(<Panel open />);
    rerender(<Panel open={false} />);
    rerender(<Panel open />);
    await exit.finish();
    expect(screen.getByRole('note')).not.toHaveAttribute('data-closing');
  });

  it('sin animaciones en el navegador desmonta en el mismo render', () => {
    const { rerender } = render(<Panel open />);
    rerender(<Panel open={false} />);
    expect(screen.queryByRole('note')).toBeNull();
  });
});
