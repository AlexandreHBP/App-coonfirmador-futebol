import { NotFoundException } from '@nestjs/common';
import { ListMatchesUseCase } from './list-matches.usecase';

describe('ListMatchesUseCase', () => {
  const matches = { findAndCount: jest.fn() };
  const groups = { findOne: jest.fn() };
  const useCase = new ListMatchesUseCase(matches as never, groups as never);
  const ctx = { groupId: 2, role: 'player' as const } as never;
  const row = {
    id: 1,
    groupId: 2,
    status: 'finished',
    scheduledAt: new Date(),
    responseDeadlineAt: new Date(),
    reminderAt: null,
    location: null,
  };

  beforeEach(() => jest.clearAllMocks());

  it('paginates the history filtered by group and status', async () => {
    groups.findOne.mockResolvedValue({ timezone: 'tz' });
    matches.findAndCount.mockResolvedValue([[row], 1]);
    const res = await useCase.listMatches(ctx, {
      page: 2,
      limit: 10,
      status: 'finished' as never,
    });
    expect(matches.findAndCount).toHaveBeenCalledWith({
      where: { groupId: 2, status: 'finished' },
      order: { scheduledAt: 'DESC' },
      skip: 10,
      take: 10,
    });
    expect(res).toMatchObject({ total: 1, page: 2, limit: 10 });
  });

  it('works without status filter', async () => {
    groups.findOne.mockResolvedValue({ timezone: 'tz' });
    matches.findAndCount.mockResolvedValue([[], 0]);
    await useCase.listMatches(ctx, { page: 1, limit: 20 });
    expect(matches.findAndCount.mock.calls[0][0].where).toEqual({ groupId: 2 });
  });

  it('404 when the group is missing', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(
      useCase.listMatches(ctx, { page: 1, limit: 20 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
