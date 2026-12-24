import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Status } from '@prisma/client';

export class SeriesSlotDto {
  @IsInt()
  @Min(1)
  @Max(7)
  @ApiProperty({ description: 'ISO weekday: Monday=1, Sunday=7' })
  weekday: number;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  @ApiProperty({ example: '18:30' })
  time: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  @ApiPropertyOptional({
    example: '19:30',
    description: 'Local Moscow end time; falls back to series duration',
  })
  endTime?: string;
}

export class CreateRecordSeriesDto {
  @Type(() => Number)
  @IsInt()
  @ApiProperty()
  clientId: number;

  @Type(() => Number)
  @IsInt()
  @ApiProperty()
  serviceId: number;

  @Type(() => Date)
  @IsDate()
  @ApiProperty({ type: String, format: 'date' })
  startDate: Date;

  @Type(() => Date)
  @IsDate()
  @ApiProperty({ type: String, format: 'date' })
  until: Date;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SeriesSlotDto)
  @ApiProperty({ type: [SeriesSlotDto] })
  slots: SeriesSlotDto[];

  @IsOptional()
  @IsPositive()
  @ApiPropertyOptional({ minimum: 1 })
  duration?: number;

  @IsOptional()
  @Min(0)
  @ApiPropertyOptional({ nullable: true, minimum: 0 })
  price?: number | null;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ nullable: true })
  description?: string | null;

  @IsOptional()
  @IsEnum(Status)
  @ApiPropertyOptional({ enum: Status, default: Status.pending })
  status?: Status;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ default: false })
  isPaid?: boolean;
}

export class UpdateRecordSeriesDto extends PartialType(CreateRecordSeriesDto, {
  skipNullProperties: false,
}) {}

export class SeriesUpdateScopeDto {
  @IsOptional()
  @IsIn(['all', 'following'])
  @ApiPropertyOptional({ enum: ['all', 'following'], default: 'all' })
  scope?: 'all' | 'following';

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'Required when scope=following',
  })
  effectiveFrom?: Date;
}
