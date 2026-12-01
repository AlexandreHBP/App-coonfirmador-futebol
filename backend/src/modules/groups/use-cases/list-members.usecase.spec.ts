import { ListMembersUseCase } from './list-members.usecase';

describe('ListMembersUseCase', () => {
  const members = { find: jest.fn() };
  const useCase = new ListMembersUseCase(members as never);
  const rows = [
    {
      id: 1,
      userId: 1,
      role: 'admin',
      accessTokenHash: null,
      createdAt: new Date(),
      user: { name: 'A', phone: '551' },
    },
  ];

  it('shows phones to admins', async () => {
    members.find.mockResolvedValue(rows);
    const res = await useCase.listMembers({
      groupId: 1,
      role: 'admin',
    } as never);
    expect(res[0].phone).toBe('551');
  });

  it('hides phones from players', async () => {
    members.find.mockResolvedValue(rows);
    const res = await useCase.listMembers({
      groupId: 1,
      role: 'player',
    } as never);
    expect(res[0].phone).toBeNull();
  });
});
