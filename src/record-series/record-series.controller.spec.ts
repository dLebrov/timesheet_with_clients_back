import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as request from 'supertest';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { RecordSeriesController } from './record-series.controller';
import { RecordSeriesService } from './record-series.service';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    context.switchToHttp().getRequest().user = { id: 7 };
    return true;
  }
}

describe('RecordSeriesController integration', () => {
  let app: INestApplication;
  const service = {
    preview: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [RecordSeriesController],
      providers: [{ provide: RecordSeriesService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(new TestAuthGuard())
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(() => app.close());

  it('validates preview payload and passes JWT tenant id', async () => {
    service.preview.mockResolvedValue([]);

    await request(app.getHttpServer())
      .post('/api/record-series/preview')
      .send({
        clientId: 1,
        serviceId: 2,
        startDate: '2026-01-05',
        until: '2026-01-12',
        slots: [{ weekday: 1, time: '10:00' }],
      })
      .expect(201);

    expect(service.preview).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 1,
        serviceId: 2,
        startDate: expect.any(Date),
        until: expect.any(Date),
      }),
      7,
    );
  });

  it('rejects invalid weekday/time slots before the service', async () => {
    await request(app.getHttpServer())
      .post('/api/record-series/preview')
      .send({
        clientId: 1,
        serviceId: 2,
        startDate: '2026-01-05',
        until: '2026-01-12',
        slots: [{ weekday: 8, time: '25:00' }],
      })
      .expect(400);
  });

  it('documents mutation counters for PATCH and DELETE responses', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );
    const path = document.paths['/api/record-series/{id}'];
    const expectedRef = {
      $ref: '#/components/schemas/RecordSeriesMutationResponseDto',
    };
    type JsonResponse = {
      content?: { 'application/json'?: { schema?: unknown } };
    };
    const patchResponse = path?.patch?.responses?.['200'] as JsonResponse;
    const deleteResponse = path?.delete?.responses?.['200'] as JsonResponse;

    expect(patchResponse.content?.['application/json']?.schema).toEqual(
      expectedRef,
    );
    expect(deleteResponse.content?.['application/json']?.schema).toEqual(
      expectedRef,
    );
    expect(
      document.components?.schemas?.RecordSeriesMutationResponseDto,
    ).toEqual(
      expect.objectContaining({
        required: expect.arrayContaining(['affectedCount', 'skippedCount']),
        properties: expect.objectContaining({
          affectedCount: expect.objectContaining({
            type: 'number',
            minimum: 0,
          }),
          skippedCount: expect.objectContaining({ type: 'number', minimum: 0 }),
        }),
      }),
    );
  });
});
