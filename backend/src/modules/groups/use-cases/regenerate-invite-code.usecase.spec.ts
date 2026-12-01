import { hashToken } from '@/common/utils/secure-token.util';
import { RegenerateInviteCodeUseCase } from './regenerate-invite-code.usecase';

describe('RegenerateInviteCodeUseCase', () => {
  it('stores only the SHA-256 and returns the plain code once with the url', async () => {
    const groups = { update: jest.fn() };
    const config = { get: jest.fn().mockReturnValue('http://app') };
    const res = await new RegenerateInviteCodeUseCase(
      groups as never,
      config as never,
    ).regenerateInviteCode({ groupId: 3 } as never);

    expect(res.code).toHaveLength(22);
    expect(res.url).toBe(`http://app/convite/${res.code}`);
    expect(groups.update).toHaveBeenCalledWith(3, {
      inviteCodeHash: hashToken(res.code),
      inviteExpiresAt: expect.any(Date),
    });
  });
});
