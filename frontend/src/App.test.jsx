import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('no monta regiones de avisos flotantes que el wireframe no dibuja', async () => {
    const { container } = render(<App />);
    await screen.findAllByRole('link');
    expect(container.querySelector('[aria-live]')).toBeNull();
  });
});
