import { IsEnum, IsNumber, Min, Max } from 'class-validator';
import { Unit } from '@prisma/client';

export class ConsumeStockDto {
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999)
  quantity!: number;

  @IsEnum(Unit)
  unit!: Unit;
}