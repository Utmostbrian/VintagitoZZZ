import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dropdown } from './Dropdown';

const OPTIONS = [
  { value: 'camisetas', label: 'Camisetas', checked: false },
  { value: 'pantalones', label: 'Pantalones', checked: false },
];

describe('Dropdown', () => {
  it('un clic en el texto de la opción la elige y cierra la lista', async () => {
    const onSelect = vi.fn();
    render(<Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    await userEvent.click(screen.getByText('Camisetas'));
    expect(onSelect).toHaveBeenCalledWith('camisetas');
    expect(screen.queryByRole('group', { name: 'Categoría' })).toBeNull();
  });

  it('un clic fuera cierra la lista sin elegir', async () => {
    const onSelect = vi.fn();
    render(
      <>
        <Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={onSelect} />
        <p>fuera</p>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    await userEvent.click(screen.getByText('fuera'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Categoría' })).toBeNull();
  });
});
