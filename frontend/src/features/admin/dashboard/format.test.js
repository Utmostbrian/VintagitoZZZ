import { describe, expect, it } from 'vitest';
import { describeChange } from './format';

describe('describeChange', () => {
  it('marca subida cuando el periodo anterior fue negativo', () => {
    expect(describeChange({ valor: 40, anterior: -20 })).toMatch(/^\+300\s?%/);
  });

  it('marca bajada cuando el valor sigue cayendo desde un negativo', () => {
    expect(describeChange({ valor: -50, anterior: -20 })).toMatch(/^-150\s?%/);
  });
});
