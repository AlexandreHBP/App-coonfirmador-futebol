import { ListMyGroupsUseCase } from './list-my-groups.usecase';

describe('ListMyGroupsUseCase', () => {
  const qb = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };
  const members = {
    findAndCount: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
  };
  const matches = { find: jest.fn() };
  const attendances = { find: jest.fn() };
  const useCase = new ListMyGroupsUseCase(
    members as never,
    matches as never,
    attendances as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('returns an empty page when the user has no groups', async () => {
    members.findAndCount.mockResolvedValue([[], 0]);
    expect(await useCase.listMyGroups(1, 1, 20)).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    });
    expect(matches.find).not.toHaveBeenCalled();
  });

  it('lists groups with next match, my answer and member counts', async () => {
    members.findAndCount.mockResolvedValue([
      [
        { groupId: 1, role: 'admin', group: { name: 'A', timezone: 'tz' } },
        { groupId: 2, role: 'player', group: { name: 'B', timezone: 'tz' } },
      ],
      2,
    ]);
    matches.find.mockResolvedValue([
      { id: 10, groupId: 1, scheduledAt: new Date('2026-12-05T20:00:00Z') },
    ]);
    qb.getRawMany.mockResolvedValue([{ groupId: '1', count: '7' }]);
    attendances.find.mockResolvedValue([{ matchId: 10, status: 'going' }]);

    const res = await useCase.listMyGroups(1, 1, 20);

    expect(res.items[0]).toMatchObject({
      id: 1,
      myRole: 'admin',
      memberCount: 7,
      nextMatch: {
        id: 10,
        scheduledAt: '2026-12-05T20:00:00.000Z',
        myStatus: 'going',
      },
    });
    expect(res.items[1]).toMatchObject({
      id: 2,
      memberCount: 0,
      nextMatch: null,
    });
  });

  it('reports myStatus null when the user has not answered', async () => {
    members.findAndCount.mockResolvedValue([
      [{ groupId: 1, role: 'player', group: { name: 'A', timezone: 'tz' } }],
      1,
    ]);
    matches.find.mockResolvedValue([
      { id: 10, groupId: 1, scheduledAt: new Date() },
    ]);
    qb.getRawMany.mockResolvedValue([]);
    attendances.find.mockResolvedValue([]);
    const res = await useCase.listMyGroups(1, 1, 20);
    expect(res.items[0].nextMatch?.myStatus).toBeNull();
  });
});
