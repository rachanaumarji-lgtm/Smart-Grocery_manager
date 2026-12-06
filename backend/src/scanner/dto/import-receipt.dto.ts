
import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  Min,
  Max,
  MinLength,
  MaxLength,
  Matches,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReceiptItemDto } from './receipt-item.dto';

export class ImportReceiptDto {
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  importKey!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  storeName?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  purchaseDate!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999)
  totalAmount?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ReceiptItemDto)
  items!: ReceiptItemDto[];
}
