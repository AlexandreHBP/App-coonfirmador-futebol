import { ConflictException } from '@nestjs/common';
import { ClaimGoalkeeperSlotUseCase } from './claim-goalkeeper-slot.usecase';

describe('ClaimGoalkeeperSlotUseCase', () => {
  const matches = { findOne: jest.fn() };
  const attendances = { upsert: jest.fn(), findOne: jest.fn() };
  const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
  const useCase = new ClaimGoalkeeperSlotUseCase(
    matches as never,
    attendances as never,
    build as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 8, role: 'player' as const };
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

  it('claims the slot as going', async () => {
    expect(await useCase.claimGoalkeeperSlot(ctx, 5, 1)).toBe('summary');
    expect(attendances.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 8,
        status: 'going',
        goalkeeperSlot: 1,
      }),
      ['matchId', 'userId'],
    );
  });

  it('409 naming the current holder when occupied', async () => {
    attendances.upsert.mockRejectedValue({ code: '23505' });
    attendances.findOne.mockResolvedValue({ user: { name: 'Carlos' } });
    await expect(useCase.claimGoalkeeperSlot(ctx, 5, 1)).rejects.toThrow(
      'Goleiro 1 já ocupada por Carlos',
    );
  });

  it('409 after the player deadline', async () => {
    jest.setSystemTime(new Date('2026-12-02T19:00:00Z'));
    await expect(useCase.claimGoalkeeperSlot(ctx, 5, 2)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
