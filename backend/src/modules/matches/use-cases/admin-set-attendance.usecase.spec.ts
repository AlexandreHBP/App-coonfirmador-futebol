import { ConflictException, NotFoundException } from '@nestjs/common';
import { AdminSetAttendanceUseCase } from './admin-set-attendance.usecase';

describe('AdminSetAttendanceUseCase', () => {
  const matches = { findOne: jest.fn() };
  const attendances = { upsert: jest.fn(), findOne: jest.fn() };
  const members = { exist: jest.fn() };
  const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
  const useCase = new AdminSetAttendanceUseCase(
    matches as never,
    attendances as never,
    members as never,
    build as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };
  const match = {
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date('2026-12-02T20:00:00Z'),
    responseDeadlineAt: new Date('2026-12-02T18:00:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-02T19:00:00Z')); // after player deadline
    matches.findOne.mockResolvedValue(match);
    members.exist.mockResolvedValue(true);
  });
  afterEach(() => jest.useRealTimers());

  it('admin can still change after the player deadline, recording who changed it', async () => {
    await useCase.adminSetAttendance(ctx, 5, 9, {
      status: 'going' as never,
      guestsCount: 1,
    });
    expect(attendances.upsert).toHaveBeenCalledWith(
      {
        matchId: 5,
        userId: 9,
        status: 'going',
        guestsCount: 1,
        updatedByUserId: 1,
      },
      ['matchId', 'userId'],
    );
  });

  it('assigns a goalkeeper slot', async () => {
    await useCase.adminSetAttendance(ctx, 5, 9, {
      status: 'going' as never,
      guestsCount: 0,
      goalkeeperSlot: 2,
    });
    expect(attendances.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        goalkeeperSlot: 2,
        updatedByUserId: 1,
        guestsCount: 0,
      }),
      ['matchId', 'userId'],
    );
  });

  it('releases the slot with null and clears it for not_going', async () => {
    await useCase.adminSetAttendance(ctx, 5, 9, {
      status: 'going' as never,
      guestsCount: 0,
      goalkeeperSlot: null,
    });
    expect(attendances.upsert.mock.calls[0][0].goalkeeperSlot).toBeNull();
    await useCase.adminSetAttendance(ctx, 5, 9, {
      status: 'not_going' as never,
      guestsCount: 4,
    });
    expect(attendances.upsert.mock.calls[1][0]).toMatchObject({
      guestsCount: 0,
      goalkeeperSlot: null,
    });
  });

  it('404 when the target is not an active member of the group', async () => {
    members.exist.mockResolvedValue(false);
    await expect(
      useCase.adminSetAttendance(ctx, 5, 77, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('409 after kickoff', async () => {
    jest.setSystemTime(new Date('2026-12-02T21:00:00Z'));
    await expect(
      useCase.adminSetAttendance(ctx, 5, 9, {
        status: 'going' as never,
        guestsCount: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
