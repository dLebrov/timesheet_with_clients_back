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
import { ClientsService } from './clients.service';
import { clientsDto } from 'src/swagger-dto/clients.dto';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { createClientParamsDto, updateClientDto } from './dto/clients.dto';
import { validateDto } from 'src/utils';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';

@ApiTags('Клиенты')
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}
  @Get()
  @ApiOperation({ summary: 'Получить всех клиентов' })
  @ApiResponse({
    status: 200,
    description: 'Список всех клиентов',
    type: [clientsDto],
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async getAllClients(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<clientsDto[]> {
    return this.clientsService.getAllClientsService(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить клиента по ID' })
  @ApiResponse({
    status: 200,
    description: 'Клиент найден',
    type: clientsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Клиент не найден',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: String, description: 'ID клиента' })
  async getClientById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<clientsDto | null> {
    const result = await this.clientsService.getClientByIdService(id, user.id);

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Клиент не найден`);
    }
  }

  @Post()
  @ApiOperation({ summary: 'Создать нового клиента' })
  @ApiResponse({
    status: 201,
    description: 'Клиент успешно создан',
    type: clientsDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async createClient(
    @Body() data: createClientParamsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<clientsDto> {
    return this.clientsService.createClientService(data, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить клиента по ID' })
  @ApiResponse({
    status: 200,
    description: 'Клиент успешно обновлен',
    type: clientsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Клиент не найден',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID клиента' })
  async updateClient(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: updateClientDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<clientsDto | null> {
    const result = validateDto(updateClientDto, data);

    if (!result.valid || !result.data) {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }

    const updatedClient = await this.clientsService.updateClientService(
      id,
      result.data,
      user.id,
    );

    if (!updatedClient) {
      throw new NotFoundException(`Клиент не найден`);
    } else {
      return updatedClient;
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить клиента по ID' })
  @ApiResponse({
    status: 200,
    description: 'Клиент успешно удален',
    type: clientsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Клиент не найден',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID клиента' })
  async deleteClient(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<clientsDto | null> {
    const deletedClient = await this.clientsService.deleteClientService(
      id,
      user.id,
    );

    if (!deletedClient) {
      throw new NotFoundException(`Клиент не найден`);
    } else {
      return deletedClient;
    }
  }
}
