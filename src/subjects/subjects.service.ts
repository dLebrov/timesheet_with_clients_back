import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { getSubjectsIncludes } from './utils';
import { subjectsDto } from 'src/swagger-dto/subjects.dto';
import { createSubjectDto, updateSubjectDto } from './dto/subjects.dto';
import { Role } from '@prisma/client';

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertTeacher(userId: number): Promise<void> {
    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (user?.role !== Role.teacher) {
      throw new ForbiddenException('Предметы доступны только преподавателю');
    }
  }

  async getAllSubjectsService(userId: number): Promise<subjectsDto[]> {
    return this.prisma.subjects.findMany({
      where: { userId },
      include: getSubjectsIncludes(),
    });
  }

  async getSubjectByIdService(
    id: number,
    userId: number,
  ): Promise<subjectsDto | null> {
    return this.prisma.subjects.findFirst({
      where: { id, userId },
      include: getSubjectsIncludes(),
    });
  }

  async createSubjectService(
    data: createSubjectDto,
    userId: number,
  ): Promise<subjectsDto> {
    await this.assertTeacher(userId);
    return this.prisma.subjects.create({
      data: { ...data, userId },
      include: getSubjectsIncludes(),
    });
  }

  async updateSubjectService(
    id: number,
    data: updateSubjectDto,
    userId: number,
  ): Promise<subjectsDto | null> {
    await this.assertTeacher(userId);
    const existingSubject = await this.prisma.subjects.findFirst({
      where: { id, userId },
    });

    if (!existingSubject) {
      return null;
    }

    return await this.prisma.subjects.update({
      where: { id },
      data,
      include: getSubjectsIncludes(),
    });
  }
  async deleteSubjectService(
    id: number,
    userId: number,
  ): Promise<subjectsDto | null> {
    await this.assertTeacher(userId);
    const existingSubject = await this.prisma.subjects.findFirst({
      where: { id, userId },
    });

    if (!existingSubject) return null;

    return this.prisma.subjects.delete({
      where: { id },
      include: getSubjectsIncludes(),
    });
  }

  // async deleteManySubjectsService(ids: number[]): Promise<number> {
  //   const result = await this.prisma.subjects.deleteMany({
  //     where: {
  //       id: {
  //         in: ids,
  //       },
  //     },
  //   });

  //   return result.count;
  // }
}
