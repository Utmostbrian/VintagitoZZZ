import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it.each([
    ['primary', 'bg-strong'],
    ['outline', 'bg-canvas'],
    ['inverse', 'bg-canvas'],
    ['ghostOnDark', 'bg-strong'],
  ])('la variante %s cambia el fondo a %s bajo el cursor y también mientras el dedo la toca', (variant, background) => {
    render(<Button variant={variant}>Ir</Button>);
    expect(screen.getByRole('button')).toHaveClass(`hover:${background}`, `active:${background}`);
  });
});
