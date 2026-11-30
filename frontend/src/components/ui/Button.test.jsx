import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it.each(['primary', 'outline', 'inverse', 'ghostOnDark'])(
    'la variante %s cambia el fondo bajo el cursor y también mientras el dedo la toca',
    (variant) => {
      render(<Button variant={variant}>Ir</Button>);
      const hoverBackground = screen.getByRole('button').className.match(/(?<![\w:-])hover:(bg-[\w-]+)/)?.[1];
      expect(hoverBackground).toBeDefined();
      expect(screen.getByRole('button')).toHaveClass(`active:${hoverBackground}`);
    },
  );
});
