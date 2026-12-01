import { IssueAccessTokenUseCase } from './issue-access-token.usecase';

describe('IssueAccessTokenUseCase', () => {
  const jwt = { signAsync: jest.fn().mockResolvedValue('jwt') };
  const users = { update: jest.fn() };
  const useCase = new IssueAccessTokenUseCase(jwt as never, users as never);
  const user = {
    id: 1,
    name: 'A',
    phone: '55',
    tokenVersion: 2,
    phoneVerifiedAt: new Date(),
  } as never;

  beforeEach(() => jest.clearAllMocks());

  it('issues a full token with sub/tv/scope', async () => {
    const res = await useCase.issueFullSession(user);
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 1,
      tv: 2,
      scope: 'full',
    });
    expect(res).toMatchObject({
      accessToken: 'jwt',
      scope: 'full',
      groupId: null,
    });
    expect(users.update).toHaveBeenCalledWith(1, {
      lastLoginAt: expect.any(Date),
    });
  });

  it('issues a group token carrying gid/mid/lv', async () => {
    const res = await useCase.issueGroupSession(user, {
      id: 7,
      groupId: 4,
      linkVersion: 3,
    } as never);
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 1,
      tv: 2,
      scope: 'group',
      gid: 4,
      mid: 7,
      lv: 3,
    });
    expect(res).toMatchObject({ scope: 'group', groupId: 4 });
  });

  it('issues a decoy group token for no account (sub 0) without touching the database', async () => {
    const res = await useCase.issueDecoyGroupSession('Zé', '55', 4);
    expect(jwt.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({ sub: 0, scope: 'group', gid: 4, mid: 0 }),
    );
    expect(res).toMatchObject({ scope: 'group', groupId: 4 });
    expect(res.user.name).toBe('Zé');
    expect(users.update).not.toHaveBeenCalled();
  });
});
