import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Theme } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { usersDto } from 'src/swagger-dto/users.dto';

export class CreateUserDto extends OmitType(usersDto, [
  'services',
  'clients',
  'id',
  'createdAt',
  'updatedAt',
]) {}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @ApiProperty({ required: false })
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @ApiProperty({ required: false })
  surname?: string;

  @IsOptional()
  @IsEnum(Theme)
  @ApiProperty({ required: false, enum: Theme })
  theme?: Theme;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @ApiProperty({ required: false, nullable: true })
  avatarUrl?: string | null;
}

export class UpdatePasswordDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty()
  currentPassword: string;

  @IsString()
  @MinLength(8)
  @ApiProperty({ minLength: 8 })
  newPassword: string;
}
