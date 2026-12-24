import { ApiProperty } from "@nestjs/swagger";
import { usersDto } from "./users.dto";
import { recordsDto } from "./records.dto";
import { IsDefined, IsNumber, ValidateNested, IsString, IsArray, IsDate, IsOptional, IsBoolean, IsPositive } from "class-validator";
import { Type } from "class-transformer";
import { subjectsDto } from "./subjects.dto";

export class servicesDto {
    @IsDefined()
    @IsNumber()
    @ApiProperty({ type: 'number', nullable: false })
    id: number;
    @IsDefined()
    @IsNumber()
    @ApiProperty({ type: 'number', nullable: false })
    userId: number;
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => usersDto)
    @ApiProperty({ type: usersDto, nullable: false })
    users?: Omit<usersDto, 'clients' | 'services' | 'password'>;
    @IsDefined()
    @IsString()
    @ApiProperty({ type: 'string', nullable: false })
    name: string;
    @IsOptional()
    @IsNumber()
    @ApiProperty({ type: 'number', nullable: true })
    subjectId?: number | null;
    @IsOptional()
    @ValidateNested()
    @Type(() => subjectsDto)
    @ApiProperty({ type: subjectsDto, nullable: true, required: false })
    subject?: Omit<subjectsDto, 'users' | 'client_subjects'> | null;
    @IsOptional()
    @IsString()
    @ApiProperty({ type: 'string', nullable: true })
    category?: string | null;
    @IsOptional()
    @IsNumber()
    @ApiProperty({ type: 'number', nullable: true })
    defaultPrice?: number | null;
    @IsDefined()
    @IsNumber()
    @IsPositive()
    @ApiProperty({ type: 'number', nullable: false, default: 60 })
    duration: number;
    @IsDefined()
    @IsBoolean()
    @ApiProperty({ type: 'boolean', nullable: false, default: true })
    isActive: boolean;
    @IsDefined()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => recordsDto)
    @ApiProperty({ type: recordsDto, isArray: true, nullable: false })
    records: Omit<recordsDto, 'clients' | 'services'>[];
    @IsDefined()
    @IsDate()
    @Type(() => Date)
    @ApiProperty({ type: 'string', nullable: false })
    createdAt: Date;
    @IsDefined()
    @IsDate()
    @Type(() => Date)
    @ApiProperty({ type: 'string', nullable: false })
    updatedAt: Date;
}
