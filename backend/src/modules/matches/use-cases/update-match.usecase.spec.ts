import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { UpdateMatchUseCase } from './update-match.usecase';

describe('UpdateMatchUseCase', () => {
  const matches = { findOne: jest.fn(), save: jest.fn(async (v) => v) };
  const groups = { findOne: jest.fn() };
  const enqueue = { enqueueTimeChanged: jest.fn() };
  const useCase = new UpdateMatchUseCase(
    matches as never,
    groups as never,
    enqueue as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 7, role: 'admin' as const };
  const baseMatch = () => ({
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date('2026-12-03T20:00:00Z'),
    responseDeadlineAt: new Date('2026-12-03T18:00:00Z'),
    reminderAt: new Date('2026-12-03T15:00:00Z'),
    reminderSentAt: new Date('2026-12-03T15:00:30Z'),
    location: null,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T12:00:00Z'));
    matches.findOne.mockResolvedValue(baseMatch());
    groups.findOne.mockResolvedValue({ id: 2, timezone: 'America/Sao_Paulo' });
  });
  afterEach(() => jest.useRealTimers());

  it('does not enqueue when scheduledAt is unchanged and keeps reminder_sent_at', async () => {
    const res = await useCase.updateMatch(ctx, 5, {
      scheduledAt: '2026-12-03T20:00:00Z',
      location: ' Campo B ',
    });
    expect(enqueue.enqueueTimeChanged).not.toHaveBeenCalled();
    expect(res.location).toBe('Campo B');
    expect(matches.save.mock.calls[0][0].reminderSentAt).not.toBeNull();
  });

  it('shifts deadline/reminder, reopens the reminder and enqueues time-changed once', async () => {
    const res = await useCase.updateMatch(ctx, 5, {
      scheduledAt: '2026-12-04T20:00:00Z',
    });
    expect(res.responseDeadlineAt).toBe('2026-12-04T18:00:00.000Z');
    expect(res.reminderAt).toBe('2026-12-04T15:00:00.000Z');
    expect(matches.save.mock.calls[0][0].reminderSentAt).toBeNull();
    expect(enqueue.enqueueTimeChanged).toHaveBeenCalledTimes(1);
    expect(enqueue.enqueueTimeChanged).toHaveBeenCalledWith({
      matchId: 5,
      oldScheduledAt: '2026-12-03T20:00:00.000Z',
      newScheduledAt: '2026-12-04T20:00:00.000Z',
      actorUserId: 7,
    });
  });

  it('honours explicit deadline/reminder and reminder null; reopens when reminder moved', async () => {
    await useCase.updateMatch(ctx, 5, {
      responseDeadlineAt: '2026-12-03T19:00:00Z',
      reminderAt: '2026-12-03T16:00:00Z',
    });
    expect(matches.save.mock.calls[0][0]).toMatchObject({
      reminderSentAt: null,
    });
    matches.findOne.mockResolvedValue(baseMatch());
    const res = await useCase.updateMatch(ctx, 5, { reminderAt: null });
    expect(res.reminderAt).toBeNull();
  });

  it('400 when the new time is in the past or the order is invalid', async () => {
    await expect(
      useCase.updateMatch(ctx, 5, { scheduledAt: '2026-12-01T11:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      useCase.updateMatch(ctx, 5, {
        responseDeadlineAt: '2026-12-03T21:00:00Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('409 after kickoff and 404 for a match of another group', async () => {
    jest.setSystemTime(new Date('2026-12-03T21:00:00Z'));
    await expect(
      useCase.updateMatch(ctx, 5, { location: 'x' }),
    ).rejects.toBeInstanceOf(ConflictException);
    matches.findOne.mockResolvedValue(null);
    await expect(useCase.updateMatch(ctx, 99, {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('404 when the group is gone', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.updateMatch(ctx, 5, {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
