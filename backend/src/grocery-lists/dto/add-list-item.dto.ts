
import {
  IsUUID,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Unit } from '@prisma/client';

export class AddListItemDto {
  @IsUUID()
  itemId!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999)
  quantity!: number;

  @IsEnum(Unit)
  unit!: Unit;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999)
  estimatedPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  preferredAisle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
