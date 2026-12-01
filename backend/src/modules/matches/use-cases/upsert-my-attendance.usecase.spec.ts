import { ConflictException, NotFoundException } from '@nestjs/common';
import { UpsertMyAttendanceUseCase } from './upsert-my-attendance.usecase';

describe('UpsertMyAttendanceUseCase', () => {
  const matches = { findOne: jest.fn() };
  const attendances = { upsert: jest.fn() };
  const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
  const useCase = new UpsertMyAttendanceUseCase(
    matches as never,
    attendances as never,
    build as never,
  );
  const player = {
    groupId: 2,
    memberId: 1,
    userId: 8,
    role: 'player' as const,
  };
  const admin = { ...player, role: 'admin' as const };
  const match = {
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date('2026-12-02T20:00:00Z'),
    responseDeadlineAt: new Date('2026-12-02T18:00:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-02T12:00:00Z'));
    matches.findOne.mockResolvedValue(match);
  });
  afterEach(() => jest.useRealTimers());

  it('saves going with guests before the deadline', async () => {
    expect(
      await useCase.upsertMyAttendance(player, 5, {
        status: 'going' as never,
        guestsCount: 2,
      }),
    ).toBe('summary');
    expect(attendances.upsert).toHaveBeenCalledWith(
      {
        matchId: 5,
        userId: 8,
        status: 'going',
        guestsCount: 2,
        updatedByUserId: null,
      },
      ['matchId', 'userId'],
    );
  });

  it('not_going clears guests and goalkeeper slot', async () => {
    await useCase.upsertMyAttendance(player, 5, {
      status: 'not_going' as never,
      guestsCount: 3,
    });
    expect(attendances.upsert.mock.calls[0][0]).toMatchObject({
      guestsCount: 0,
      goalkeeperSlot: null,
    });
  });

  it('player gets 409 after the deadline, admin still can until kickoff', async () => {
    jest.setSystemTime(new Date('2026-12-02T19:00:00Z'));
    await expect(
      useCase.upsertMyAttendance(player, 5, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      useCase.upsertMyAttendance(admin, 5, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).resolves.toBe('summary');
    jest.setSystemTime(new Date('2026-12-02T20:30:00Z'));
    await expect(
      useCase.upsertMyAttendance(admin, 5, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('404 for a match of another group', async () => {
    matches.findOne.mockResolvedValue(null);
    await expect(
      useCase.upsertMyAttendance(player, 99, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
