import { describe, it, expect } from '@jest/globals';
import { Unit } from '@prisma/client';
import { convertQuantity } from './units';

describe('Grocery unit conversion', () => {
  it('converts kilograms to grams', () => {
    expect(
      Number(
        convertQuantity(
          2,
          Unit.KILOGRAM,
          Unit.GRAM,
        ),
      ),
    ).toBe(2000);
  });

  it('converts grams to kilograms', () => {
    expect(
      Number(
        convertQuantity(
          500,
          Unit.GRAM,
          Unit.KILOGRAM,
        ),
      ),
    ).toBe(0.5);
  });

  it('converts litres to millilitres', () => {
    expect(
      Number(
        convertQuantity(
          2,
          Unit.LITER,
          Unit.MILLILITER,
        ),
      ),
    ).toBe(2000);
  });

  it('converts millilitres to litres', () => {
    expect(
      Number(
        convertQuantity(
          500,
          Unit.MILLILITER,
          Unit.LITER,
        ),
      ),
    ).toBe(0.5);
  });

  it('converts dozen to pieces', () => {
    expect(
      Number(
        convertQuantity(
          2,
          Unit.DOZEN,
          Unit.PIECE,
        ),
      ),
    ).toBe(24);
  });

  it('preserves identical units', () => {
    expect(
      Number(
        convertQuantity(
          5,
          Unit.PIECE,
          Unit.PIECE,
        ),
      ),
    ).toBe(5);
  });

  it('rejects incompatible units', () => {
    expect(() =>
      convertQuantity(
        1,
        Unit.LITER,
        Unit.KILOGRAM,
      ),
    ).toThrow();
  });
});