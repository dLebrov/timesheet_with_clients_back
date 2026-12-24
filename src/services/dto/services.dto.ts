import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class createServiceDto {
  @IsString()
  @ApiProperty()
  name: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @ApiProperty({ type: Number, required: false, nullable: true })
  subjectId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @ApiProperty({ type: String, required: false, nullable: true })
  category?: string | null;

  @IsOptional()
  @IsNumber()
  @ApiProperty({ type: Number, required: false, nullable: true })
  defaultPrice?: number | null;

  @IsOptional()
  @IsPositive()
  @ApiProperty({ required: false, default: 60 })
  duration?: number;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false, default: true })
  isActive?: boolean;
}

export class updateServiceDto extends PartialType(createServiceDto, {
  skipNullProperties: false,
}) {}
