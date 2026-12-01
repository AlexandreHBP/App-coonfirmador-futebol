import { UnauthorizedException } from '@nestjs/common';
import { RefreshSessionUseCase } from './refresh-session.usecase';

describe('RefreshSessionUseCase', () => {
  const users = { findOne: jest.fn() };
  const members = { findOne: jest.fn() };
  const tokens = {
    issueFullSession: jest.fn().mockResolvedValue({ accessToken: 'f' }),
    issueGroupSession: jest.fn().mockResolvedValue({ accessToken: 'g' }),
  };
  const build = () =>
    new RefreshSessionUseCase(
      users as never,
      members as never,
      tokens as never,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue({ id: 1, active: true });
  });

  it('renews a full session', async () => {
    const res = await build().refreshSession({ userId: 1, scope: 'full' });
    expect(res).toEqual({ accessToken: 'f' });
  });

  it('renews a group session bound to the same membership', async () => {
    members.findOne.mockResolvedValue({ id: 3, userId: 1, groupId: 2 });
    const res = await build().refreshSession({
      userId: 1,
      scope: 'group',
      groupId: 2,
      memberId: 3,
    });
    expect(members.findOne).toHaveBeenCalledWith({
      where: { id: 3, userId: 1 },
    });
    expect(res).toEqual({ accessToken: 'g' });
  });

  it('rejects inactive users and missing memberships', async () => {
    users.findOne.mockResolvedValue({ id: 1, active: false });
    await expect(
      build().refreshSession({ userId: 1, scope: 'full' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    users.findOne.mockResolvedValue({ id: 1, active: true });
    members.findOne.mockResolvedValue(null);
    await expect(
      build().refreshSession({ userId: 1, scope: 'group', memberId: 3 }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
