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
import { Client_subjectsService } from './client_subjects.service';
import { client_subjectsDto } from 'src/swagger-dto/client_subjects.dto';
import {
  createClient_subjectsDto,
  updateClient_subjectsDto,
} from './dto/client_subjects.dto';
import { validateDto } from 'src/utils';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';

@ApiTags('Связь клиентов и предметов')
@Controller('client_subjects')
export class Client_subjectsController {
  constructor(
    private readonly client_subjectsService: Client_subjectsService,
  ) {}
  @Get()
  @ApiOperation({ summary: 'Получить все связи клиентов и предметов' })
  @ApiResponse({
    status: 200,
    description: 'Получить все связи клиентов и предметов',
    type: [client_subjectsDto],
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async getAllClient_subjects(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto[]> {
    return this.client_subjectsService.getAllClient_subjectsService(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить связь клиента и предмета по ID' })
  @ApiResponse({
    status: 200,
    description: 'Связь клиента и предмета найдена',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связь клиента и предмета не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: 'id',
    type: String,
    description: 'ID связи клиента и предмета',
  })
  async getClient_subjectById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto | null> {
    const result =
      await this.client_subjectsService.getClient_subjectByIdService(
        id,
        user.id,
      );

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Связь клиента и предмета не найдена`);
    }
  }

  @Get(':id/client')
  @ApiOperation({
    summary: 'Получить связи клиентов и предметов по ID клиента',
  })
  @ApiResponse({
    status: 200,
    description: 'Связь клиентов и предметов найдена',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связь клиентов и предметов не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: 'id',
    type: String,
    description: 'ID клиента',
  })
  async getClient_subjectsByClientId(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto[] | null> {
    const result =
      await this.client_subjectsService.getClient_subjectsByClientIdService(
        id,
        user.id,
      );

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Связь клиента и предмета не найдена`);
    }
  }

  @Get(':id/subject')
  @ApiOperation({
    summary: 'Получить связи клиентов и предметов по ID предмета',
  })
  @ApiResponse({
    status: 200,
    description: 'Связь клиентов и предметов найдена',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связь клиентов и предметов не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: String, description: 'ID предмета' })
  async getClient_subjectsBySubjectId(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto[] | null> {
    const result =
      await this.client_subjectsService.getClient_subjectsBySubjectIdService(
        id,
        user.id,
      );

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Связь клиента и предмета не найдена`);
    }
  }

  @Post()
  @ApiOperation({ summary: 'Создать новую связь клиентов и предметов' })
  @ApiResponse({
    status: 201,
    description: 'Связь клиентов и предметов успешно создана',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async createClient_subject(
    @Body() data: createClient_subjectsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto> {
    const result = validateDto(createClient_subjectsDto, data);

    if (result.valid && result.data) {
      return this.client_subjectsService.createClient_subjectService(
        result.data,
        user.id,
      );
    } else {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить связь клиентов и предметов по ID' })
  @ApiResponse({
    status: 200,
    description: 'Связь клиентов и предметов успешно обновлена',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связь клиентов и предметов не найдена',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID связи клиентов и предметов',
  })
  async updateClient_subject(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: updateClient_subjectsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto | null> {
    const result = validateDto(updateClient_subjectsDto, data);

    if (!result.valid || !result.data) {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }

    const updatedSubject =
      await this.client_subjectsService.updateClient_subjectService(
        id,
        result.data,
        user.id,
      );

    if (!updatedSubject) {
      throw new NotFoundException(`Связь клиентов и предметов не найдена`);
    } else {
      return updatedSubject;
    }
  }

  @Delete('deleteMany')
  @ApiOperation({ summary: 'Удалить связи клиентов и предметов по ID' })
  @ApiResponse({
    status: 200,
    description: 'Связи клиентов и предметов успешно удалены',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связи клиентов и предметов не найдены',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async deleteManyClient_subject(
    @Body('ids') ids: number[],
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<number> {
    if (!ids || ids.length === 0) {
      throw new BadRequestException(
        'IDs связей клиентов и предметов не переданы',
      );
    }

    const deletedCount =
      await this.client_subjectsService.deleteManyClient_subjectsService(
        ids,
        user.id,
      );

    if (deletedCount === null) {
      throw new NotFoundException('Одна или несколько связей не найдены');
    }

    return deletedCount;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить связь клиентов и предметов по ID' })
  @ApiResponse({
    status: 200,
    description: 'Связь клиентов и предметов успешно удалена',
    type: client_subjectsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Связь клиентов и предметов не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID связи клиентов и предметов',
  })
  async deleteClient_subject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<client_subjectsDto | null> {
    const result =
      await this.client_subjectsService.deleteClient_subjectService(
        id,
        user.id,
      );

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Связь клиентов и предметов не найдена`);
    }
  }
}
