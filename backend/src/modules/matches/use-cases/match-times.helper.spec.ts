import { BadRequestException } from '@nestjs/common';
import dayjs from '@/common/utils/dayjs';
import { assertTimesOrder, computeDefaultTimes } from './match-times.helper';

describe('match-times.helper', () => {
  const now = dayjs.utc('2026-12-01T12:00:00Z');

  it('defaults: deadline 2h before the game and reminder 3h before the deadline', () => {
    const t = computeDefaultTimes(
      dayjs.utc('2026-12-03T20:00:00Z'),
      120,
      180,
      now,
    );
    expect(t.responseDeadlineAt.toISOString()).toBe('2026-12-03T18:00:00.000Z');
    expect(t.reminderAt?.toISOString()).toBe('2026-12-03T15:00:00.000Z');
  });

  it('clamps the deadline to kickoff and drops a past reminder', () => {
    const t = computeDefaultTimes(
      dayjs.utc('2026-12-01T13:00:00Z'),
      120,
      180,
      now,
    );
    expect(t.responseDeadlineAt.toISOString()).toBe('2026-12-01T13:00:00.000Z');
    expect(t.reminderAt).toBeNull();
  });

  it('rejects deadline after kickoff and reminder not before the deadline', () => {
    const base = { scheduledAt: new Date('2026-12-03T20:00:00Z') };
    expect(() =>
      assertTimesOrder({
        ...base,
        responseDeadlineAt: new Date('2026-12-03T21:00:00Z'),
        reminderAt: null,
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      assertTimesOrder({
        ...base,
        responseDeadlineAt: new Date('2026-12-03T18:00:00Z'),
        reminderAt: new Date('2026-12-03T18:00:00Z'),
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      assertTimesOrder({
        ...base,
        responseDeadlineAt: new Date('2026-12-03T18:00:00Z'),
        reminderAt: new Date('2026-12-03T15:00:00Z'),
      }),
    ).not.toThrow();
  });
});
