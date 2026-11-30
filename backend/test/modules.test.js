import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC_DIR = fileURLToPath(new URL('../src/', import.meta.url));
// server.js abre la conexión y el puerto al importarse; se prueba arrancándolo con node.
const ENTRY_POINT = 'server.js';

const sourceFiles = readdirSync(SRC_DIR, { recursive: true })
  .filter((file) => file.endsWith('.js') && file !== ENTRY_POINT)
  .map((file) => relative(SRC_DIR, join(SRC_DIR, file)));

describe('módulos del Core API', () => {
  it.each(sourceFiles)('%s se importa sin errores', async (file) => {
    await expect(import(join(SRC_DIR, file))).resolves.toBeDefined();
  });
});
