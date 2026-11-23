import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PresentationCard } from './PresentationCard';

const renderCard = (props) =>
  render(
    <ul>
      <PresentationCard title="Nike x NFL Sudadera" alt="Nike x NFL Sudadera" {...props} />
    </ul>,
  );

describe('PresentationCard', () => {
  it('sin foto usa fondo claro y texto oscuro, como la tarjeta vacía del wireframe', () => {
    renderCard({});
    expect(screen.getByRole('listitem')).toHaveClass('bg-canvas', 'text-strong');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('con foto escribe en blanco sobre la imagen', () => {
    renderCard({ source: 'products/nike-nfl' });
    expect(screen.getByRole('listitem')).toHaveClass('bg-ink', 'text-paper');
    expect(screen.getByRole('img', { name: 'Nike x NFL Sudadera' })).toBeInTheDocument();
  });
});
