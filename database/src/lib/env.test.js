import { describe, expect, it } from 'vitest';
import { assertNotProduction } from './env';

describe('assertNotProduction', () => {
  it('permite solo las bases de dev y staging', () => {
    expect(() => assertNotProduction('vintagitozzz_dev')).not.toThrow();
    expect(() => assertNotProduction('vintagitozzz_staging')).not.toThrow();
  });

  it('bloquea producción y cualquier otra base', () => {
    expect(() => assertNotProduction('vintagitozzz_prod')).toThrow(/bloqueada/);
    expect(() => assertNotProduction('vintagitozzz')).toThrow(/bloqueada/);
  });

  it('bloquea también dev cuando NODE_ENV=production', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => assertNotProduction('vintagitozzz_dev')).toThrow(/bloqueada/);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
