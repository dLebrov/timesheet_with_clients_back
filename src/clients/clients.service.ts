import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { clientsDto } from 'src/swagger-dto/clients.dto';
import { getClientIncludes } from './utils';
import { createClientParamsDto, updateClientDto } from './dto/clients.dto';
import { Prisma, Role } from '@prisma/client';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllClientsService(userId: number): Promise<clientsDto[]> {
    return this.prisma.clients.findMany({
      where: { userId },
      include: getClientIncludes(),
      orderBy: { createdAt: 'desc' },
    });
  }

  async getClientByIdService(
    id: number,
    userId: number,
  ): Promise<clientsDto | null> {
    return this.prisma.clients.findFirst({
      where: { id, userId },
      include: getClientIncludes(),
    });
  }

  private async validateSubjectsAndRole(
    tx: Prisma.TransactionClient,
    userId: number,
    grade: string | null | undefined,
    group: string | null | undefined,
    subjectIds: number[],
  ): Promise<void> {
    const user = await tx.users.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    if (
      user.role === Role.doctor &&
      (grade != null || group != null || subjectIds.length > 0)
    ) {
      throw new BadRequestException(
        'Поля grade, group и subjectIds доступны только преподавателю',
      );
    }

    if (subjectIds.length > 0) {
      const count = await tx.subjects.count({
        where: { id: { in: subjectIds }, userId },
      });
      if (count !== subjectIds.length) {
        throw new NotFoundException('Один или несколько предметов не найдены');
      }
    }
  }

  async createClientService(
    data: createClientParamsDto,
    userId: number,
  ): Promise<clientsDto> {
    const { subjectIds = [], ...clientData } = data;

    return this.prisma.$transaction(async (tx) => {
      await this.validateSubjectsAndRole(
        tx,
        userId,
        clientData.grade,
        clientData.group,
        subjectIds,
      );
      const client = await tx.clients.create({
        data: { ...clientData, userId },
      });
      if (subjectIds.length > 0) {
        await tx.client_subjects.createMany({
          data: subjectIds.map((subjectId) => ({
            clientId: client.id,
            subjectId,
          })),
        });
      }
      return tx.clients.findUniqueOrThrow({
        where: { id: client.id },
        include: getClientIncludes(),
      });
    });
  }

  async updateClientService(
    id: number,
    data: updateClientDto,
    userId: number,
  ): Promise<clientsDto | null> {
    return this.prisma.$transaction(async (tx) => {
      const existingClient = await tx.clients.findFirst({
        where: { id, userId },
      });
      if (!existingClient) return null;

      const { subjectIds, ...clientData } = data;
      await this.validateSubjectsAndRole(
        tx,
        userId,
        clientData.grade !== undefined ? clientData.grade : existingClient.grade,
        clientData.group !== undefined ? clientData.group : existingClient.group,
        subjectIds ?? [],
      );

      await tx.clients.update({ where: { id }, data: clientData });
      if (subjectIds !== undefined) {
        await tx.client_subjects.deleteMany({ where: { clientId: id } });
        if (subjectIds.length > 0) {
          await tx.client_subjects.createMany({
            data: subjectIds.map((subjectId) => ({ clientId: id, subjectId })),
          });
        }
      }

      return tx.clients.findUniqueOrThrow({
        where: { id },
        include: getClientIncludes(),
      });
    });
  }
  async deleteClientService(
    id: number,
    userId: number,
  ): Promise<clientsDto | null> {
    const existingClient = await this.prisma.clients.findFirst({
      where: { id, userId },
    });

    if (!existingClient) {
      return null;
    }

    return this.prisma.clients.delete({
      where: { id },
      include: getClientIncludes(),
    });
  }
}
