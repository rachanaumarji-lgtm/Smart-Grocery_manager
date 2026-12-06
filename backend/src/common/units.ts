
import { BadRequestException } from '@nestjs/common';
import { Unit } from '@prisma/client';

const definitions: Record<Unit, { group: string; factor: number }> = {
  PIECE: { group: 'count', factor: 1 },
  DOZEN: { group: 'count', factor: 12 },
  GRAM: { group: 'mass', factor: 1 },
  KILOGRAM: { group: 'mass', factor: 1000 },
  MILLILITER: { group: 'volume', factor: 1 },
  LITER: { group: 'volume', factor: 1000 },
  PACKET: { group: 'packet', factor: 1 },
  BOTTLE: { group: 'bottle', factor: 1 },
};

export function convertQuantity(
  quantity: number,
  from: Unit,
  to: Unit,
): number {
  const source = definitions[from];
  const target = definitions[to];

  if (!source || !target || source.group !== target.group) {
    throw new BadRequestException(
      `Cannot convert ${from} to ${to}`,
    );
  }

  return (quantity * source.factor) / target.factor;
}
