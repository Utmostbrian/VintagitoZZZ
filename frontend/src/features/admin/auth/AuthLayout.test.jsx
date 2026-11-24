import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthLayout } from './AuthLayout';

const INK = 'rgb(0, 0, 0)';
const PAPER = 'rgb(255, 255, 255)';

// jsdom no procesa Tailwind (vitest corre con css: false): se cargan solo las reglas de foco
// de theme.css, con los dos tokens de color resueltos, para medir el anillo que deja la cascada.
// Se mide en campos de texto porque jsdom solo les garantiza :focus-visible a ellos.
const focusRules = readFileSync(path.resolve(import.meta.dirname, '../../../styles/theme.css'), 'utf8')
  .match(/[^{}/]*:focus-visible[^{}]*\{[^{}]*\}/g)
  .join('\n')
  .replaceAll('var(--color-ink)', INK)
  .replaceAll('var(--color-paper)', PAPER);

function focusRingColorOf(element) {
  element.focus();
  return getComputedStyle(element).outlineColor;
}

beforeEach(() => {
  const style = document.createElement('style');
  style.textContent = focusRules;
  document.head.append(style);
  return () => style.remove();
});

describe('Anillo de foco en la tarjeta de acceso (RNF-03, WCAG 2.4.7)', () => {
  it('en el panel blanco de recuperación el anillo es de tinta, no blanco sobre blanco', () => {
    render(
      <AuthLayout title="Código de Verificación">
        <input aria-label="Dígito 1 de 6" />
      </AuthLayout>,
    );
    expect(focusRingColorOf(screen.getByLabelText('Dígito 1 de 6'))).toBe(INK);
  });

  it('sobre la tarjeta negra del inicio de sesión el anillo sigue siendo blanco', () => {
    render(
      <AuthLayout>
        <input aria-label="Correo electrónico" />
      </AuthLayout>,
    );
    expect(focusRingColorOf(screen.getByLabelText('Correo electrónico'))).toBe(PAPER);
  });
});

describe('Fila de huellas del pie (wireframes «Inicio de sesión»)', () => {
  it('dibuja las 17 huellas del wireframe con el recurso huellas.webp', () => {
    const { container } = render(<AuthLayout />);
    const paws = container.querySelectorAll('img[src="/assets/mascot/huellas.webp"]');
    expect(paws).toHaveLength(17);
    expect(container.querySelector('img[src="/assets/mascot/logoprincipal.webp"][width="64"]')).toBeNull();
  });
});

describe('Escala de las pantallas de acceso', () => {
  it('la pantalla de acceso escala como el panel, sobre el lienzo de su wireframe (cambio 40)', () => {
    const { container } = render(<AuthLayout subtitle="Panel de administración" />);
    expect(container.firstElementChild).toHaveAttribute('data-admin-panel');
  });
});
