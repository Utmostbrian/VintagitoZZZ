import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// El router del navegador se crea al importar App, así que cada URL necesita una importación limpia.
const renderAppAt = async (url) => {
  window.history.replaceState(null, '', url);
  vi.resetModules();
  const { App } = await import('./App');
  return render(<App />);
};

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('no monta regiones de avisos flotantes que el wireframe no dibuja', async () => {
    const { container } = await renderAppAt('/');
    await screen.findAllByRole('link');
    expect(container.querySelector('[aria-live]')).toBeNull();
  });

  it('cada página y el fin de su carga entran con un fundido dentro del contenido', async () => {
    await renderAppAt('/');
    expect(await screen.findByRole('main')).toHaveClass('[&>*]:animate-fade-in');
  });

  // Cambio 7: /colecciones y /dev/ui-kit ya no existen; la 404 se conserva por decisión del responsable.
  // Cambio 41: la 404 se dibuja sola, sin la barra ni el pie, como su wireframe.
  it.each(['/no-existe', '/colecciones', '/dev/ui-kit', '/colecciones/no-existe'])(
    '%s muestra la 404 sin la barra ni el pie',
    async (url) => {
      await renderAppAt(url);
      expect(await screen.findByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
      expect(screen.queryByRole('banner')).not.toBeInTheDocument();
      expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Saltar al contenido' })).not.toBeInTheDocument();
      expect(window.location.pathname).toBe(url);
    },
  );

  it.each(['/', '/catalogo', '/no-existe'])('%s muestra el aviso de cookies en la primera visita', async (url) => {
    await renderAppAt(url);
    expect(await screen.findByRole('region', { name: 'COOKIES DE NAVEGACIÓN' })).toBeInTheDocument();
  });

  it('dentro de la vista en vivo del panel (iframe) no muestra el aviso', async () => {
    vi.spyOn(window, 'top', 'get').mockReturnValue({});
    await renderAppAt('/');
    await screen.findAllByRole('link');
    expect(screen.queryByRole('region', { name: 'COOKIES DE NAVEGACIÓN' })).toBeNull();
  });
});
