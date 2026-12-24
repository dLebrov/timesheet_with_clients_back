import { OmitType, PartialType } from '@nestjs/swagger';
import { clientsDto } from 'src/swagger-dto/clients.dto';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsInt, IsOptional } from 'class-validator';

export class createClientDto extends OmitType(clientsDto, [
  'id',
  'users',
  'client_subjects',
  'records',
  'createdAt',
  'updatedAt',
]) {}

export class createClientParamsDto extends OmitType(clientsDto, [
  'id',
  'users',
  'userId',
  'client_subjects',
  'records',
  'createdAt',
  'updatedAt',
]) {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @ApiProperty({ type: [Number], required: false })
  subjectIds?: number[];
}

export class updateClientDto extends PartialType(createClientParamsDto, {
  skipNullProperties: false,
}) {}
