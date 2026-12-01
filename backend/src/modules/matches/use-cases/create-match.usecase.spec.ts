import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CreateMatchUseCase } from './create-match.usecase';

describe('CreateMatchUseCase', () => {
  const matches = {
    exist: jest.fn(),
    save: jest.fn(async (v) => ({ id: 1, ...v })),
    create: jest.fn((v) => v),
  };
  const groups = { findOne: jest.fn() };
  const useCase = new CreateMatchUseCase(matches as never, groups as never);
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T12:00:00Z'));
    groups.findOne.mockResolvedValue({
      id: 2,
      timezone: 'America/Sao_Paulo',
      defaultDeadlineMinutes: 120,
      defaultReminderMinutes: 180,
      defaultLocation: 'Quadra',
    });
    matches.exist.mockResolvedValue(false);
  });
  afterEach(() => jest.useRealTimers());

  it('applies group defaults (deadline 2h before, reminder 3h before deadline) and default location', async () => {
    const res = await useCase.createMatch(ctx, {
      scheduledAt: '2026-12-03T20:00:00Z',
    });
    expect(res.responseDeadlineAt).toBe('2026-12-03T18:00:00.000Z');
    expect(res.reminderAt).toBe('2026-12-03T15:00:00.000Z');
    expect(res.location).toBe('Quadra');
    expect(res.status).toBe('scheduled');
  });

  it('uses explicit deadline/reminder; reminder null disables it; past reminder is dropped', async () => {
    const dto = {
      scheduledAt: '2026-12-03T20:00:00Z',
      responseDeadlineAt: '2026-12-03T19:00:00Z',
      location: ' Campo ',
    };
    expect(
      await useCase.createMatch(ctx, {
        ...dto,
        reminderAt: '2026-12-03T10:00:00Z',
      }),
    ).toMatchObject({
      responseDeadlineAt: '2026-12-03T19:00:00.000Z',
      reminderAt: '2026-12-03T10:00:00.000Z',
      location: 'Campo',
    });
    expect(
      (await useCase.createMatch(ctx, { ...dto, reminderAt: null })).reminderAt,
    ).toBeNull();
    expect(
      (
        await useCase.createMatch(ctx, {
          ...dto,
          reminderAt: '2026-11-30T10:00:00Z',
        })
      ).reminderAt,
    ).toBeNull();
  });

  it('400 when the game is not in the future', async () => {
    await expect(
      useCase.createMatch(ctx, { scheduledAt: '2026-12-01T11:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 on invalid order (deadline after kickoff)', async () => {
    await expect(
      useCase.createMatch(ctx, {
        scheduledAt: '2026-12-03T20:00:00Z',
        responseDeadlineAt: '2026-12-03T21:00:00Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('409 when the group already has a scheduled match', async () => {
    matches.exist.mockResolvedValue(true);
    await expect(
      useCase.createMatch(ctx, { scheduledAt: '2026-12-03T20:00:00Z' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('409 when the partial unique index wins a race; other errors propagate', async () => {
    matches.save.mockRejectedValueOnce({ code: '23505' });
    await expect(
      useCase.createMatch(ctx, { scheduledAt: '2026-12-03T20:00:00Z' }),
    ).rejects.toBeInstanceOf(ConflictException);
    matches.save.mockRejectedValueOnce(new Error('db'));
    await expect(
      useCase.createMatch(ctx, { scheduledAt: '2026-12-03T20:00:00Z' }),
    ).rejects.toThrow('db');
  });

  it('404 when the group is missing', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(
      useCase.createMatch(ctx, { scheduledAt: '2026-12-03T20:00:00Z' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
