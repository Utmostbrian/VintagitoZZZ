import { describe, expect, it } from 'vitest';
import { formatTime } from './chatFormat';

describe('formatTime', () => {
  it('muestra la hora en reloj de 24 horas, como el wireframe P-12 («10:24», «15:40»)', () => {
    expect(formatTime(new Date(2026, 10, 23, 10, 24).toISOString())).toBe('10:24');
    expect(formatTime(new Date(2026, 10, 23, 15, 40).toISOString())).toBe('15:40');
  });
});
