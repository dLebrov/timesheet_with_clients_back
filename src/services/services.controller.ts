import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { ServicesService } from './services.service';
import { servicesDto } from 'src/swagger-dto/services.dto';
import { createServiceDto, updateServiceDto } from './dto/services.dto';
import { validateDto } from 'src/utils';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';

@ApiTags('Услуги')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}
  @Get()
  @ApiOperation({ summary: 'Получить все услуги' })
  @ApiResponse({
    status: 200,
    description: 'Получить все услуги',
    type: [servicesDto],
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async getAllServices(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<servicesDto[]> {
    return this.servicesService.getAllServicesService(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить услугу по ID' })
  @ApiResponse({
    status: 200,
    description: 'Услуга найдена',
    type: servicesDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Услуга не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: String, description: 'ID услуги' })
  async getServiceById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<servicesDto | null> {
    const result = await this.servicesService.getServiceByIdService(
      id,
      user.id,
    );

    if (result) return result;

    throw new NotFoundException('Услуга не найдена');
  }

  @Post()
  @ApiOperation({ summary: 'Создать новую услугу' })
  @ApiResponse({
    status: 201,
    description: 'Услуга успешно создан',
    type: servicesDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async createService(
    @Body() data: createServiceDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<servicesDto> {
    const result = validateDto(createServiceDto, data);

    if (result.valid && result.data) {
      return this.servicesService.createServiceService({
        ...result.data,
        userId: user.id,
      });
    } else {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить услугу по ID' })
  @ApiResponse({
    status: 200,
    description: 'Услуга успешно обновлена',
    type: servicesDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Услуга не найдена',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID услуги' })
  async updateService(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: updateServiceDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<servicesDto | null> {
    const result = validateDto(updateServiceDto, data);

    if (!result.valid || !result.data) {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }

    const updatedService = await this.servicesService.updateServiceService(
      id,
      result.data,
      user.id,
    );

    if (!updatedService) {
      throw new NotFoundException(`Услуга не найдена`);
    } else {
      return updatedService;
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить услугу по ID' })
  @ApiResponse({
    status: 200,
    description: 'Услуга успешно удалена',
    type: servicesDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Услуга не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID услуги' })
  async deleteService(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<servicesDto | null> {
    const result = await this.servicesService.deleteServiceService(
      id,
      user.id,
    );

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Услуга не найдена`);
    }
  }
}
