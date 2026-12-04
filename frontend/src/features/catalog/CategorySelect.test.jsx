import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CategorySelect } from './CategorySelect';

const OPTIONS = [
  { value: '', label: 'Todo' },
  { value: 'camisas', label: 'Camisas' },
  { value: 'pantalones', label: 'Pantalones' },
  { value: 'chaquetas', label: 'Chaquetas' },
];

function Harness({ onChange = () => {}, initialValue = '' }) {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <CategorySelect
        label="Categorías"
        options={OPTIONS}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type="button">Después</button>
    </>
  );
}

const combobox = () => screen.getByRole('combobox', { name: 'Categorías' });
const activeOption = () => document.getElementById(combobox().getAttribute('aria-activedescendant'));

describe('CategorySelect (caja de despliegue del wireframe)', () => {
  it('no abre el menú nativo del sistema: no hay <select> y la lista empieza cerrada', () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('select')).toBeNull();
    expect(combobox()).toHaveAttribute('aria-expanded', 'false');
    // Sin filtro muestra su rótulo, no el texto de la opción vacía («Todo»).
    expect(combobox()).toHaveTextContent('Categorías');
    expect(combobox()).not.toHaveTextContent('Todo');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  // La caja mide 59 px del lienzo: 26 px reales a 390. El área táctil va en el texto porque el botón es absolute.
  it('el texto de la caja lleva el área táctil de 44 px reales', () => {
    render(<Harness />);
    expect(combobox().firstElementChild).toHaveClass('tap-area');
  });

  // SVG Catálogo móvil: el triángulo mide 28,58 × 15,75 a 17,3 px del borde de arriba y 15,2 del derecho.
  it('bajo lg el triángulo tiene la medida y el lugar del wireframe móvil', () => {
    render(<Harness />);
    expect(combobox().nextElementSibling).toHaveClass('top-[17.3px]', 'right-[15.2px]', 'h-[15.75px]', 'w-[28.58px]');
  });

  // Bajo lg la caja mide 302 del lienzo con texto de 35: un tipo de 19 caracteres («Chaquetas y abrigos») se partía y salía
  // de la caja, y uno de 18 quedaba bajo el triángulo. Bajo lg el nombre va en una línea, cortado antes del triángulo, sin
  // recortar el área táctil del tap-area; desde lg no cambia nada.
  it('bajo lg un nombre largo queda en una línea dentro de la caja, sin llegar al triángulo', () => {
    render(<Harness initialValue="chaquetas" />);
    expect(combobox()).toHaveClass('max-lg:pr-[54px]');
    const tapArea = combobox().firstElementChild;
    expect(tapArea).toHaveClass('tap-area');
    expect(tapArea.className).not.toMatch(/truncate|overflow/);
    expect(tapArea.firstElementChild).toHaveClass('max-lg:block', 'max-lg:truncate');
    expect(tapArea).toHaveTextContent('Chaquetas');
  });

  it('muestra el nombre de la categoría elegida en la caja cerrada', () => {
    render(<Harness initialValue="pantalones" />);
    expect(combobox()).toHaveTextContent('Pantalones');
  });

  it('con un clic abre la lista con la caja del desplegable de Colecciones y marca la opción elegida', async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="camisas" />);
    await user.click(combobox());
    const listbox = screen.getByRole('listbox', { name: 'Categorías' });
    expect(combobox()).toHaveAttribute('aria-expanded', 'true');
    expect(combobox()).toHaveAttribute('aria-controls', listbox.id);
    expect(listbox).toHaveClass('border-4', 'border-t-0', 'bg-paper', 'z-40');
    // Hot feature (26/11/2026): la lista entra subiendo, con la clase compartida de todos los desplegables.
    expect(listbox).toHaveClass('starting:translate-y-2', 'starting:opacity-0', 'data-closing:translate-y-2');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(OPTIONS.map((option) => option.label));
    expect(screen.getByRole('option', { name: 'Camisas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Pantalones' })).toHaveAttribute('aria-selected', 'false');
  });

  it('elegir una opción con clic la aplica, cierra la lista y deja el foco en la caja', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    await user.click(combobox());
    await user.click(screen.getByRole('option', { name: 'Chaquetas' }));
    expect(onChange).toHaveBeenCalledWith('chaquetas');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(combobox()).toHaveFocus();
    expect(combobox()).toHaveTextContent('Chaquetas');
  });

  it('las flechas abren la lista y mueven la opción activa; Enter la elige', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} initialValue="camisas" />);
    combobox().focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(activeOption()).toHaveTextContent('Camisas');
    await user.keyboard('{ArrowDown}');
    expect(activeOption()).toHaveTextContent('Pantalones');
    expect(activeOption()).toHaveAttribute('data-active');
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(activeOption()).toHaveTextContent('Todo');
    await user.keyboard('{End}');
    expect(activeOption()).toHaveTextContent('Chaquetas');
    await user.keyboard('{ArrowDown}');
    expect(activeOption()).toHaveTextContent('Chaquetas');
    await user.keyboard('{Home}{ArrowDown}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('pantalones');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(combobox()).not.toHaveAttribute('aria-activedescendant');
  });

  it('Espacio elige la opción activa y cierra la lista', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    combobox().focus();
    await user.keyboard('{ArrowDown}{ArrowDown}[Space]');
    expect(onChange).toHaveBeenCalledWith('camisas');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(combobox()).toHaveTextContent('Camisas');
  });

  it('con el puntero quieto sobre una fila, las flechas dejan en negro solo la opción activa', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(combobox());
    await user.hover(screen.getByRole('option', { name: 'Camisas' }));
    await user.keyboard('{ArrowDown}');
    expect(activeOption()).toHaveTextContent('Pantalones');
    // jsdom no aplica :hover: se comprueba que ninguna fila se pinta por el puntero, solo por data-active.
    screen.getAllByRole('option').forEach((option) => {
      expect(option.className).not.toMatch(/hover:/);
      expect(option).toHaveClass('data-active:bg-ink');
    });
    expect(screen.getByRole('option', { name: 'Camisas' })).not.toHaveAttribute('data-active');
  });

  it('Escape cierra sin cambiar la categoría y el foco sigue en la caja', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    await user.click(combobox());
    await user.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(combobox()).toHaveFocus();
  });

  it('Tab elige la opción activa, cierra la lista y sigue al siguiente control', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    combobox().focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.tab();
    expect(onChange).toHaveBeenCalledWith('camisas');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
  });

  // El <select> nativo solo avisaba cuando el valor cambiaba: repetir la categoría duplicaba la entrada del historial.
  it('volver a elegir la categoría ya elegida cierra la lista sin avisar del cambio', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} initialValue="camisas" />);
    await user.click(combobox());
    await user.click(screen.getByRole('option', { name: 'Camisas' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(combobox()).toHaveTextContent('Camisas');
  });

  it('salir con Tab de la lista abierta sin mover la opción activa no avisa del cambio', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} initialValue="camisas" />);
    await user.click(combobox());
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
  });

  it('se cierra al tocar fuera de la caja', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(combobox());
    await user.click(screen.getByRole('button', { name: 'Después' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  // jsdom no calcula cajas: el contrato va por clases y la medida real, en el PR. Bajo lg la caja es la del wireframe
  // Catálogo móvil, 302 × 59 con borde 3; desde lg, la de escritorio con borde 2. Las filas, pegadas, miden 62 px del
  // lienzo: 25 px reales a 360 y 27 a 390. Con tap-area cada una tomaba 9–10 px de la de arriba (y la primera, de la caja),
  // así que la fila entera es el objetivo y no se amplía.
  it('la caja mide lo del wireframe y cada fila de la lista es su propio objetivo, sin pisar a la vecina', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(combobox()).toHaveClass('h-[59px]', 'lg:h-12', 'text-[35px]');
    expect(combobox().parentElement).toHaveClass('[--frame:3px]', 'lg:[--frame:2px]', 'border-(length:--frame)');
    await user.click(combobox());
    screen.getAllByRole('option').forEach((option) => {
      expect(option).toHaveClass('h-[62px]');
      expect(option).not.toHaveClass('tap-area');
    });
  });

  // En f3f8e1a el text-lg daba al botón de escritorio el interlineado de 1,556 (30,33 px a 19,5); el text-[35px] móvil no
  // lo trae y el interlineado caía a 29,25 px.
  it('desde lg el botón conserva el interlineado de escritorio anterior a la versión móvil', () => {
    render(<Harness />);
    expect(combobox()).toHaveClass('lg:text-[19.5px]', 'lg:leading-(--text-lg--line-height)');
  });

  it('el triángulo gira al abrir, como el del desplegable de Colecciones', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const triangle = () => container.querySelector('[aria-hidden="true"]');
    expect(triangle()).not.toHaveClass('rotate-180');
    await user.click(combobox());
    expect(triangle()).toHaveClass('rotate-180');
  });
});
