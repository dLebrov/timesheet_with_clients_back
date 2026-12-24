import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RecordsController } from './records.controller';
import type { RecordsService } from './records.service';

describe('RecordsController legacy search contract', () => {
  const recordsService = { searchRecordsService: jest.fn() };
  const controller = new RecordsController(
    recordsService as unknown as RecordsService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('keeps the develop 404 response when the interval is free', async () => {
    recordsService.searchRecordsService.mockResolvedValue(null);

    await expect(
      controller.searchRecordByDateAndTime(
        { id: 42 },
        '2026-01-10T00:00:00.000Z',
        '1970-01-01T10:00:00.000Z',
        '1970-01-01T11:00:00.000Z',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(recordsService.searchRecordsService).toHaveBeenCalledWith(
      42,
      new Date('2026-01-10T10:00:00.000Z'),
      new Date('2026-01-10T11:00:00.000Z'),
    );
  });

  it('rejects invalid legacy query values', async () => {
    await expect(
      controller.searchRecordByDateAndTime(
        { id: 42 },
        'invalid',
        'invalid',
        'invalid',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(recordsService.searchRecordsService).not.toHaveBeenCalled();
  });
});
