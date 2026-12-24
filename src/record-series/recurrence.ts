import { BadRequestException } from '@nestjs/common';
import { SeriesSlotDto } from './dto/record-series.dto';

export const MOSCOW_TIMEZONE = 'Europe/Moscow';
const MOSCOW_OFFSET_HOURS = 3;
const MAX_OCCURRENCES = 1000;
const MAX_RANGE_DAYS = 730;

export interface OccurrencePreview {
  startsAt: Date;
  endsAt: Date;
}

export function moscowToday(now = new Date()): Date {
  const moscow = new Date(
    now.getTime() + MOSCOW_OFFSET_HOURS * 60 * 60 * 1000,
  );
  return new Date(
    Date.UTC(
      moscow.getUTCFullYear(),
      moscow.getUTCMonth(),
      moscow.getUTCDate(),
    ),
  );
}

export function buildOccurrences(
  startDate: Date,
  until: Date,
  slots: SeriesSlotDto[],
  duration: number,
): OccurrencePreview[] {
  const start = Date.UTC(
    startDate.getUTCFullYear(),
    startDate.getUTCMonth(),
    startDate.getUTCDate(),
  );
  const end = Date.UTC(
    until.getUTCFullYear(),
    until.getUTCMonth(),
    until.getUTCDate(),
  );
  if (end < start) {
    throw new BadRequestException('until не может быть раньше startDate');
  }
  if ((end - start) / 86_400_000 > MAX_RANGE_DAYS) {
    throw new BadRequestException('Диапазон серии не может превышать 730 дней');
  }
  if (duration <= 0) {
    throw new BadRequestException('duration должен быть положительным');
  }

  const uniqueSlots = new Map<string, SeriesSlotDto>();
  for (const slot of slots) {
    const key = `${slot.weekday}:${slot.time}`;
    if (uniqueSlots.has(key)) {
      throw new BadRequestException('Время серии не должно повторяться');
    }
    uniqueSlots.set(key, slot);
  }
  const occurrences: OccurrencePreview[] = [];

  for (let day = start; day <= end; day += 86_400_000) {
    const date = new Date(day);
    const weekday = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
    for (const slot of uniqueSlots.values()) {
      if (slot.weekday !== weekday) continue;
      const [hours, minutes] = slot.time.split(':').map(Number);
      const startsAt = new Date(
        Date.UTC(
          date.getUTCFullYear(),
          date.getUTCMonth(),
          date.getUTCDate(),
          hours - MOSCOW_OFFSET_HOURS,
          minutes,
        ),
      );
      let endsAt = new Date(startsAt.getTime() + duration * 60_000);
      if (slot.endTime) {
        const [endHours, endMinutes] = slot.endTime.split(':').map(Number);
        endsAt = new Date(
          Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
            endHours - MOSCOW_OFFSET_HOURS,
            endMinutes,
          ),
        );
        if (endsAt <= startsAt) {
          throw new BadRequestException(
            'Окончание слота должно быть позже начала',
          );
        }
      }
      occurrences.push({
        startsAt,
        endsAt,
      });
      if (occurrences.length > MAX_OCCURRENCES) {
        throw new BadRequestException('Серия содержит более 1000 записей');
      }
    }
  }

  return occurrences.sort(
    (left, right) => left.startsAt.getTime() - right.startsAt.getTime(),
  );
}
