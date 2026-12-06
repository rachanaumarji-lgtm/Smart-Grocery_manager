import {
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateGroceryListDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;
}