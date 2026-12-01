import { DisableInviteCodeUseCase } from './disable-invite-code.usecase';

describe('DisableInviteCodeUseCase', () => {
  it('clears the invite hash of the group in the context', async () => {
    const groups = { update: jest.fn() };
    await new DisableInviteCodeUseCase(groups as never).disableInviteCode({
      groupId: 3,
    } as never);
    expect(groups.update).toHaveBeenCalledWith(3, {
      inviteCodeHash: null,
      inviteExpiresAt: null,
    });
  });
});
