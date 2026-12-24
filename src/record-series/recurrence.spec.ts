import { BadRequestException } from '@nestjs/common';
import { buildOccurrences } from './recurrence';

describe('buildOccurrences', () => {
  it('supports multiple weekdays and Moscow local time', () => {
    const result = buildOccurrences(
      new Date('2026-01-05'),
      new Date('2026-01-11'),
      [
        { weekday: 1, time: '10:00' },
        { weekday: 3, time: '18:30' },
      ],
      60,
    );

    expect(result.map(({ startsAt }) => startsAt.toISOString())).toEqual([
      '2026-01-05T07:00:00.000Z',
      '2026-01-07T15:30:00.000Z',
    ]);
    expect(result[0].endsAt.toISOString()).toBe('2026-01-05T08:00:00.000Z');
  });

  it('rejects an excessive materialization range', () => {
    expect(() =>
      buildOccurrences(
        new Date('2026-01-01'),
        new Date('2029-01-01'),
        [{ weekday: 1, time: '10:00' }],
        60,
      ),
    ).toThrow(BadRequestException);
  });

  it('uses an optional end time for each slot', () => {
    const result = buildOccurrences(
      new Date('2026-01-05'),
      new Date('2026-01-05'),
      [{ weekday: 1, time: '10:00', endTime: '11:30' }],
      60,
    );

    expect(result[0].startsAt.toISOString()).toBe('2026-01-05T07:00:00.000Z');
    expect(result[0].endsAt.toISOString()).toBe('2026-01-05T08:30:00.000Z');
  });

  it('rejects an end time before the start time', () => {
    expect(() =>
      buildOccurrences(
        new Date('2026-01-05'),
        new Date('2026-01-05'),
        [{ weekday: 1, time: '10:00', endTime: '09:30' }],
        60,
      ),
    ).toThrow(BadRequestException);
  });
});
