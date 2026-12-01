import { NotFoundException } from '@nestjs/common';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';

describe('BuildMatchSummaryUseCase', () => {
  const qb = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };
  const attendances = { createQueryBuilder: jest.fn(() => qb) };
  const members = { count: jest.fn() };
  const groups = { findOne: jest.fn() };
  const useCase = new BuildMatchSummaryUseCase(
    attendances as never,
    members as never,
    groups as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'player' as const };
  const match = {
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date('2099-01-01'),
    responseDeadlineAt: new Date('2099-01-01'),
  };
  const row = (
    userId: number,
    name: string,
    status: string,
    guestsCount = 0,
    goalkeeperSlot: number | null = null,
  ) => ({ userId, user: { name }, status, guestsCount, goalkeeperSlot });

  beforeEach(() => {
    groups.findOne.mockResolvedValue({ timezone: 'tz' });
    members.count.mockResolvedValue(6);
  });

  it('computes totals: +1 for going, guests add to total present, keepers counted once', async () => {
    qb.getMany.mockResolvedValue([
      row(1, 'Eu', 'going', 2),
      row(2, 'Goleiro', 'going', 0, 1),
      row(3, 'Goleiro2', 'going', 1, 2),
      row(4, 'Fora', 'not_going'),
    ]);
    const res = await useCase.buildMatchSummary(ctx, match as never);
    expect(res.totals).toEqual({
      confirmed: 3,
      fieldPlayers: 1,
      goalkeepers: 2,
      guests: 3,
      totalPresent: 6,
      notGoing: 1,
      pending: 2,
    });
    expect(res.goalkeeperSlots).toEqual([
      { slot: 1, user: { id: 2, name: 'Goleiro' } },
      { slot: 2, user: { id: 3, name: 'Goleiro2' } },
    ]);
    expect(res.votes.going.map((v) => v.name)).toEqual(['Eu']);
    expect(res.votes.goalkeeper1[0].name).toBe('Goleiro');
    expect(res.votes.notGoing[0].name).toBe('Fora');
    expect(res.myAttendance).toEqual({
      status: 'going',
      guestsCount: 2,
      goalkeeperSlot: null,
    });
    expect(res.myRole).toBe('player');
  });

  it('free slots and no answer', async () => {
    qb.getMany.mockResolvedValue([]);
    const res = await useCase.buildMatchSummary(ctx, match as never);
    expect(res.goalkeeperSlots.every((s) => s.user === null)).toBe(true);
    expect(res.myAttendance).toBeNull();
    expect(res.totals.pending).toBe(6);
  });

  it('returns an empty summary when there is no match', async () => {
    const res = await useCase.buildMatchSummary(ctx, null);
    expect(res.match).toBeNull();
    expect(res.totals.totalPresent).toBe(0);
  });

  it('404 when the group is missing', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.buildMatchSummary(ctx, null)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
