import {
  IsUUID,
  IsInt,
  IsBoolean,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

export class AddRecipeToListDto {
  @IsUUID()
  listId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  servings?: number;

  @IsOptional()
  @IsBoolean()
  onlyMissing?: boolean;

  @IsOptional()
  @IsBoolean()
  includeOptional?: boolean;
}