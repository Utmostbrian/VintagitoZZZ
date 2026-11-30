import { describe, expect, it, vi } from 'vitest';
import { memoizeFor } from '../src/utils/memoizeFor.js';

const TTL_MS = 1000;

function fakeClock(start = 0) {
  let current = start;
  return {
    now: () => current,
    advance: (ms) => {
      current += ms;
    },
  };
}

describe('memoizeFor', () => {
  it('reutiliza el valor mientras no vence el TTL y lo recarga después', async () => {
    const clock = fakeClock();
    const load = vi.fn().mockResolvedValueOnce('v1').mockResolvedValueOnce('v2');
    const cached = memoizeFor(TTL_MS, load, clock.now);

    expect(await cached()).toBe('v1');
    clock.advance(TTL_MS - 1);
    expect(await cached()).toBe('v1');
    clock.advance(1);
    expect(await cached()).toBe('v2');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('peticiones simultáneas comparten una sola carga', async () => {
    const load = vi.fn().mockResolvedValue('v1');
    const cached = memoizeFor(TTL_MS, load, fakeClock().now);

    await Promise.all([cached(), cached(), cached()]);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('no guarda una carga fallida: la siguiente llamada reintenta', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('caída')).mockResolvedValueOnce('v1');
    const cached = memoizeFor(TTL_MS, load, fakeClock().now);

    await expect(cached()).rejects.toThrow('caída');
    expect(await cached()).toBe('v1');
  });
});
