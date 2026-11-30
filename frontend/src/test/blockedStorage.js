import { vi } from 'vitest';

/** Chrome y Brave con las cookies bloqueadas lanzan SecurityError al solo leer window.localStorage o sessionStorage. */
export function blockBrowserStorage() {
  for (const storageName of ['localStorage', 'sessionStorage']) {
    vi.spyOn(window, storageName, 'get').mockImplementation(() => {
      throw new DOMException('El almacenamiento está bloqueado', 'SecurityError');
    });
  }
}
