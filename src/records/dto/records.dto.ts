import { OmitType, PartialType } from '@nestjs/swagger';
import { recordsDto } from 'src/swagger-dto/records.dto';

export class createRecordDto extends OmitType(recordsDto, [
  'id',
  'clients',
  'services',
  'ownerId',
  'createdAt',
  'updatedAt',
]) {}

export class updateRecordDto extends PartialType(createRecordDto, {
  skipNullProperties: false,
}) {}
