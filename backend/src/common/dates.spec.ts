import {
  parseDateOnly,
  todayDate,
} from './dates';
import { describe, it, expect } from '@jest/globals';
describe('Grocery date utilities', () => {
  it('parses a valid date', () => {
    expect(
      parseDateOnly('2026-12-06')
        .toISOString()
        .slice(0, 10),
    ).toBe('2026-12-06');
  });

  it('rejects invalid date text', () => {
    expect(() =>
      parseDateOnly('invalid-date'),
    ).toThrow();
  });

  it('returns a valid current date', () => {
    expect(
      Number.isNaN(todayDate().getTime()),
    ).toBe(false);
  });
});