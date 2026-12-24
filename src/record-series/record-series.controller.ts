import {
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
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from 'src/auth/current-user.decorator';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import {
  CreateRecordSeriesDto,
  SeriesUpdateScopeDto,
  UpdateRecordSeriesDto,
} from './dto/record-series.dto';
import { RecordSeriesMutationResponseDto } from './dto/record-series-response.dto';
import { RecordSeriesService } from './record-series.service';

@ApiTags('Серии записей')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('record-series')
export class RecordSeriesController {
  constructor(private readonly service: RecordSeriesService) {}

  @Get()
  getAll(@CurrentUser() user: AuthenticatedUser) {
    return this.service.getAll(user.id);
  }

  @Post('preview')
  preview(
    @Body() data: CreateRecordSeriesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.preview(data, user.id);
  }

  @Get(':id')
  async getById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const series = await this.service.getById(id, user.id);
    if (!series) throw new NotFoundException('Серия не найдена');
    return series;
  }

  @Post()
  create(
    @Body() data: CreateRecordSeriesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.create(data, user.id);
  }

  @Patch(':id')
  @ApiOkResponse({
    description: 'Series scope updated; protected occurrences are skipped',
    type: RecordSeriesMutationResponseDto,
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateRecordSeriesDto,
    @Query() scope: SeriesUpdateScopeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const series = await this.service.update(id, data, scope, user.id);
    if (!series) throw new NotFoundException('Серия не найдена');
    return series;
  }

  @Delete(':id')
  @ApiOkResponse({
    description: 'Series scope deactivated; protected occurrences are skipped',
    type: RecordSeriesMutationResponseDto,
  })
  async deactivate(
    @Param('id', ParseIntPipe) id: number,
    @Query() scope: SeriesUpdateScopeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const series = await this.service.deactivate(id, user.id, scope);
    if (!series) throw new NotFoundException('Серия не найдена');
    return series;
  }
}
