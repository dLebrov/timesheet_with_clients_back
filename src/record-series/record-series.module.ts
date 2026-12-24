import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RecordSeriesController } from './record-series.controller';
import { RecordSeriesService } from './record-series.service';

@Module({
  imports: [PrismaModule],
  controllers: [RecordSeriesController],
  providers: [RecordSeriesService],
})
export class RecordSeriesModule {}
