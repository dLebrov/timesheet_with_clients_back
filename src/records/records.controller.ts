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
  Query,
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
import { RecordsService } from './records.service';
import { recordsDto } from 'src/swagger-dto/records.dto';
import { createRecordDto, updateRecordDto } from './dto/records.dto';
import { validateDto } from 'src/utils';
import { RecordFiltersDto } from './dto/record-filters.dto';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';

@ApiTags('Записи')
@Controller('records')
export class RecordsController {
  constructor(private readonly recordsService: RecordsService) {}
  @Get()
  @ApiOperation({ summary: 'Получить все записи' })
  @ApiResponse({
    status: 200,
    description: 'Получить все записи',
    type: [recordsDto],
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async getAllRecords(
    @CurrentUser() user: AuthenticatedUser,
    @Query() filters: RecordFiltersDto,
  ): Promise<recordsDto[]> {
    return this.recordsService.getAllRecordsService(user.id, filters);
  }

  @Get('search')
  @ApiOperation({ summary: 'Поиск записи по дате и времени' })
  @ApiResponse({ status: 200, type: recordsDto })
  @ApiResponse({ status: 404, description: 'Запись не найдена' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async searchRecordByDateAndTime(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date: string,
    @Query('startTime') startTime: string,
    @Query('endTime') endTime: string,
  ): Promise<recordsDto> {
    const day = new Date(date);
    const start = new Date(startTime);
    const end = new Date(endTime);
    if ([day, start, end].some((value) => !Number.isFinite(value.getTime()))) {
      throw new BadRequestException('Некорректная дата или время');
    }

    const midnight = day.setUTCHours(0, 0, 0, 0);
    const startsAt = new Date(
      midnight + start.getTime() - start.setUTCHours(0, 0, 0, 0),
    );
    const endsAt = new Date(
      midnight + end.getTime() - end.setUTCHours(0, 0, 0, 0),
    );
    const result = await this.recordsService.searchRecordsService(
      user.id,
      startsAt,
      endsAt,
    );
    if (!result) throw new NotFoundException('Запись не найдена');
    return result;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить запись по ID' })
  @ApiResponse({
    status: 200,
    description: 'Запись найдена',
    type: recordsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Запись не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: String, description: 'ID записи' })
  async getRecordById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<recordsDto | null> {
    const result = await this.recordsService.getRecordByIdService(id, user.id);

    if (result) {
      return result;
    } else {
      throw new NotFoundException(`Запись не найдена`);
    }
  }

  @Post()
  @ApiOperation({ summary: 'Создать новую запись' })
  @ApiResponse({
    status: 201,
    description: 'Запись успешно создан',
    type: recordsDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async createRecord(
    @Body() data: createRecordDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<recordsDto> {
    const result = validateDto(createRecordDto, data);

    if (result.valid && result.data) {
      return this.recordsService.createRecordService(result.data, user.id);
    } else {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Обновить запись по ID' })
  @ApiResponse({
    status: 200,
    description: 'Запись успешно обновлена',
    type: recordsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Запись не найдена',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные данные',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID записи' })
  async updateRecord(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: updateRecordDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<recordsDto | null> {
    const result = validateDto(updateRecordDto, data);

    if (!result.valid || !result.data) {
      throw new BadRequestException(
        result.errors.map((error) => error.message + ','),
      );
    }

    const updatedRecord = await this.recordsService.updateRecordService(
      id,
      result.data,
      user.id,
    );

    if (!updatedRecord) {
      throw new NotFoundException(`Запись не найдена`);
    } else {
      return updatedRecord;
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить запись по ID' })
  @ApiResponse({
    status: 200,
    description: 'Запись успешно удалена',
    type: recordsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Запись не найдена',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: Number, description: 'ID записи' })
  async deleteRecords(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<recordsDto | null> {
    const result = await this.recordsService.deleteRecordService(id, user.id);

    if (result) {
      return result;
    } else {
      throw new NotFoundException('Запись не найдена');
    }
  }
}
