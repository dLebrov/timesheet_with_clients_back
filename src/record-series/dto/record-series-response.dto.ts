import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SeriesSlotDto } from './record-series.dto';

class RecordSeriesClientResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  userId: number;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  surname?: string | null;

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  birthDate?: Date | null;

  @ApiPropertyOptional({ nullable: true })
  grade?: string | null;

  @ApiPropertyOptional({ nullable: true })
  group?: string | null;

  @ApiPropertyOptional({ nullable: true })
  description?: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

class RecordSeriesServiceResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  userId: number;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  subjectId?: number | null;

  @ApiPropertyOptional({ nullable: true })
  category?: string | null;

  @ApiPropertyOptional({ nullable: true })
  defaultPrice?: number | null;

  @ApiProperty()
  duration: number;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}

export class RecordSeriesMutationResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  ownerId: number;

  @ApiProperty()
  clientId: number;

  @ApiProperty()
  serviceId: number;

  @ApiProperty({ type: String, format: 'date' })
  startDate: Date;

  @ApiProperty({ type: String, format: 'date' })
  until: Date;

  @ApiProperty({ type: [SeriesSlotDto] })
  slots: SeriesSlotDto[];

  @ApiProperty()
  duration: number;

  @ApiProperty({ default: 'Europe/Moscow' })
  timezone: string;

  @ApiPropertyOptional({ nullable: true })
  price?: number | null;

  @ApiPropertyOptional({ nullable: true })
  description?: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({ type: RecordSeriesClientResponseDto })
  client: RecordSeriesClientResponseDto;

  @ApiProperty({ type: RecordSeriesServiceResponseDto })
  service: RecordSeriesServiceResponseDto;

  @ApiProperty({
    minimum: 0,
    description:
      'Future pending and unpaid occurrences changed by the operation',
  })
  affectedCount: number;

  @ApiProperty({
    minimum: 0,
    description:
      'Future protected occurrences skipped because they are paid or not pending',
  })
  skippedCount: number;
}
