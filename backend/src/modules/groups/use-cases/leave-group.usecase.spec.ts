import { LeaveGroupUseCase } from './leave-group.usecase';

describe('LeaveGroupUseCase', () => {
  it('removes the caller own membership (last-admin guard lives in RemoveMember)', async () => {
    const remove = { removeMember: jest.fn() };
    const ctx = { groupId: 2, memberId: 4, userId: 1, role: 'player' as const };
    await new LeaveGroupUseCase(remove as never).leaveGroup(ctx);
    expect(remove.removeMember).toHaveBeenCalledWith(ctx, 4);
  });
});
