import {
  IsNumber,
  IsEnum,
  IsOptional,
  IsString,
  Min,
  Max,
  MaxLength,
  Matches,
} from 'class-validator';
import { Unit } from '@prisma/client';

export class RecordPriceDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999999999.99)
  price!: number;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  quantity!: number;

  @IsEnum(Unit)
  unit!: Unit;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  storeName?: string;
}