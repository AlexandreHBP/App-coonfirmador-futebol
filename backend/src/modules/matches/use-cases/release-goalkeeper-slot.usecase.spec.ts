import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ReleaseGoalkeeperSlotUseCase } from './release-goalkeeper-slot.usecase';

describe('ReleaseGoalkeeperSlotUseCase', () => {
  const matches = { findOne: jest.fn() };
  const attendances = { findOne: jest.fn(), update: jest.fn() };
  const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
  const useCase = new ReleaseGoalkeeperSlotUseCase(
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
  const admin = { ...player, userId: 1, role: 'admin' as const };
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

  it('holder releases own slot (no audit user)', async () => {
    attendances.findOne.mockResolvedValue({ userId: 8 });
    await useCase.releaseGoalkeeperSlot(player, 5, 1);
    expect(attendances.update).toHaveBeenCalledWith(
      { matchId: 5, userId: 8 },
      { goalkeeperSlot: null, updatedByUserId: null },
    );
  });

  it('403 when a player releases someone else slot', async () => {
    attendances.findOne.mockResolvedValue({ userId: 9 });
    await expect(
      useCase.releaseGoalkeeperSlot(player, 5, 1),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('admin releases anyone and is audited', async () => {
    attendances.findOne.mockResolvedValue({ userId: 9 });
    await useCase.releaseGoalkeeperSlot(admin, 5, 2);
    expect(attendances.update).toHaveBeenCalledWith(
      { matchId: 5, userId: 9 },
      { goalkeeperSlot: null, updatedByUserId: 1 },
    );
  });

  it('is a no-op when the slot is free', async () => {
    attendances.findOne.mockResolvedValue(null);
    expect(await useCase.releaseGoalkeeperSlot(player, 5, 1)).toBe('summary');
    expect(attendances.update).not.toHaveBeenCalled();
  });

  it('409 after the deadline for players', async () => {
    jest.setSystemTime(new Date('2026-12-02T19:00:00Z'));
    await expect(
      useCase.releaseGoalkeeperSlot(player, 5, 1),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
