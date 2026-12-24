import { OmitType, PartialType } from '@nestjs/swagger';
import { subjectsDto } from 'src/swagger-dto/subjects.dto';

export class createSubjectDto extends OmitType(subjectsDto, [
  'id',
  'userId',
  'users',
  'client_subjects',
  'createdAt',
  'updatedAt',
]) {}

export class updateSubjectDto extends PartialType(createSubjectDto, {
  skipNullProperties: false,
}) {}
