import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { servicesDto } from 'src/swagger-dto/services.dto';
import { getServicesIncludes } from './utils';
import { createServiceDto, updateServiceDto } from './dto/services.dto';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateRoleFields(
    tx: Prisma.TransactionClient,
    userId: number,
    data: Pick<createServiceDto, 'subjectId' | 'category'>,
  ): Promise<void> {
    const user = await tx.users.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');

    if (user.role === Role.teacher && data.category != null) {
      throw new BadRequestException('Поле category доступно только врачу');
    }
    if (user.role === Role.doctor && data.subjectId != null) {
      throw new BadRequestException('Поле subjectId доступно только преподавателю');
    }
    if (data.subjectId != null) {
      const subject = await tx.subjects.findFirst({
        where: { id: data.subjectId, userId },
        select: { id: true },
      });
      if (!subject) throw new NotFoundException('Предмет не найден');
    }
  }

  async getAllServicesService(userId: number): Promise<servicesDto[]> {
    return this.prisma.services.findMany({
      where: { userId },
      include: getServicesIncludes(),
    });
  }

  async getServiceByIdService(
    id: number,
    userId: number,
  ): Promise<servicesDto | null> {
    return this.prisma.services.findFirst({
      where: { id, userId },
      include: getServicesIncludes(),
    });
  }

  async createServiceService(
    data: Omit<createServiceDto, 'userId'> & { userId: number },
  ): Promise<servicesDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.validateRoleFields(tx, data.userId, data);
      return tx.services.create({
        data,
        include: getServicesIncludes(),
      });
    });
  }

  async updateServiceService(
    id: number,
    data: updateServiceDto,
    userId: number,
  ): Promise<servicesDto | null> {
    return this.prisma.$transaction(async (tx) => {
      const existingService = await tx.services.findFirst({
        where: { id, userId },
      });
      if (!existingService) return null;

      await this.validateRoleFields(tx, userId, data);
      return tx.services.update({
        where: { id },
        data,
        include: getServicesIncludes(),
      });
    });
  }
  async deleteServiceService(
    id: number,
    userId: number,
  ): Promise<servicesDto | null> {
    return this.prisma.$transaction(async (tx) => {
      const existingService = await tx.services.findFirst({
        where: { id, userId },
      });
      if (!existingService) return null;

      await tx.record_series.updateMany({
        where: { serviceId: id, ownerId: userId },
        data: { isActive: false },
      });
      return tx.services.update({
        where: { id },
        data: { isActive: false },
        include: getServicesIncludes(),
      });
    });
  }
}
