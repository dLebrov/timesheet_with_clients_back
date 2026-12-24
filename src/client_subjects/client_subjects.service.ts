import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { client_subjectsDto } from 'src/swagger-dto/client_subjects.dto';
import {
  createClient_subjectsDto,
  updateClient_subjectsDto,
} from './dto/client_subjects.dto';
import { getClient_subjectsIncludes } from './utils';
import { Role } from '@prisma/client';

@Injectable()
export class Client_subjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertTeacher(userId: number): Promise<void> {
    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (user?.role !== Role.teacher) {
      throw new ForbiddenException(
        'Связи с предметами доступны только преподавателю',
      );
    }
  }

  async getAllClient_subjectsService(
    userId: number,
  ): Promise<client_subjectsDto[]> {
    return this.prisma.client_subjects.findMany({
      where: { clients: { userId } },
      include: getClient_subjectsIncludes(),
    });
  }

  async getClient_subjectByIdService(
    id: number,
    userId: number,
  ): Promise<client_subjectsDto | null> {
    return this.prisma.client_subjects.findFirst({
      where: { id, clients: { userId } },
      include: getClient_subjectsIncludes(),
    });
  }

  async getClient_subjectsByClientIdService(
    id: number,
    userId: number,
  ): Promise<client_subjectsDto[] | null> {
    const client = await this.prisma.clients.findFirst({
      where: { id, userId },
    });

    if (!client) return null;

    return this.prisma.client_subjects.findMany({
      where: { clientId: id },
      include: getClient_subjectsIncludes(),
    });
  }

  async getClient_subjectsBySubjectIdService(
    id: number,
    userId: number,
  ): Promise<client_subjectsDto[] | null> {
    const subject = await this.prisma.subjects.findFirst({
      where: { id, userId },
    });

    if (!subject) return null;

    return this.prisma.client_subjects.findMany({
      where: { subjectId: id, clients: { userId } },
      include: getClient_subjectsIncludes(),
    });
  }

  async createClient_subjectService(
    data: createClient_subjectsDto,
    userId: number,
  ): Promise<client_subjectsDto> {
    await this.assertTeacher(userId);
    const [client, subject] = await Promise.all([
      this.prisma.clients.findFirst({
        where: { id: data.clientId, userId },
      }),
      this.prisma.subjects.findFirst({
        where: { id: data.subjectId, userId },
      }),
    ]);

    if (!client || !subject) {
      throw new NotFoundException('Клиент или предмет не найдены');
    }

    return this.prisma.client_subjects.create({
      data,
      include: getClient_subjectsIncludes(),
    });
  }

  async updateClient_subjectService(
    id: number,
    data: updateClient_subjectsDto,
    userId: number,
  ): Promise<client_subjectsDto | null> {
    await this.assertTeacher(userId);
    const existingSubject = await this.prisma.client_subjects.findFirst({
      where: { id, clients: { userId } },
    });

    if (!existingSubject) {
      return null;
    }

    const clientId = data.clientId ?? existingSubject.clientId;
    const subjectId = data.subjectId ?? existingSubject.subjectId;

    const [targetClient, targetSubject] = await Promise.all([
      this.prisma.clients.findFirst({
        where: { id: clientId, userId },
      }),
      this.prisma.subjects.findFirst({
        where: { id: subjectId, userId },
      }),
    ]);

    if (!targetClient || !targetSubject) {
      throw new NotFoundException('Клиент или предмет не найдены');
    }

    return await this.prisma.client_subjects.update({
      where: { id },
      data,
      include: getClient_subjectsIncludes(),
    });
  }
  async deleteClient_subjectService(
    id: number,
    userId: number,
  ): Promise<client_subjectsDto | null> {
    await this.assertTeacher(userId);
    const existingSubject = await this.prisma.client_subjects.findFirst({
      where: { id, clients: { userId } },
    });

    if (!existingSubject) return null;

    return this.prisma.client_subjects.delete({
      where: { id },
      include: getClient_subjectsIncludes(),
    });
  }
  async deleteManyClient_subjectsService(
    ids: number[],
    userId: number,
  ): Promise<number | null> {
    await this.assertTeacher(userId);
    const uniqueIds = [...new Set(ids)];
    const ownedCount = await this.prisma.client_subjects.count({
      where: {
        id: { in: uniqueIds },
        clients: { userId },
      },
    });

    if (ownedCount !== uniqueIds.length) return null;

    const result = await this.prisma.client_subjects.deleteMany({
      where: {
        id: { in: uniqueIds },
        clients: { userId },
      },
    });

    return result.count;
  }
}
