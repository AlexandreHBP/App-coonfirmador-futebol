import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const users = { findOne: jest.fn() };
  const members = { findOne: jest.fn() };
  const config = { getOrThrow: jest.fn().mockReturnValue('s'.repeat(40)) };
  const strategy = new JwtStrategy(
    config as never,
    users as never,
    members as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue({ id: 1, active: true, tokenVersion: 2 });
    members.findOne.mockResolvedValue({
      id: 3,
      userId: 1,
      groupId: 4,
      linkVersion: 1,
    });
  });

  it('accepts a full token with matching tokenVersion', async () => {
    await expect(
      strategy.validate({ sub: 1, tv: 2, scope: 'full' }),
    ).resolves.toEqual({ userId: 1, scope: 'full' });
  });

  it('rejects unknown users, inactive users and a revoked tokenVersion', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(
      strategy.validate({ sub: 1, tv: 2, scope: 'full' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    users.findOne.mockResolvedValue({ id: 1, active: false, tokenVersion: 2 });
    await expect(
      strategy.validate({ sub: 1, tv: 2, scope: 'full' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    users.findOne.mockResolvedValue({ id: 1, active: true, tokenVersion: 3 });
    await expect(
      strategy.validate({ sub: 1, tv: 2, scope: 'full' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects the decoy token (sub 0 has no account)', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(
      strategy.validate({
        sub: 0,
        tv: 0,
        scope: 'group',
        gid: 4,
        mid: 0,
        lv: 0,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts a group token bound to its membership', async () => {
    await expect(
      strategy.validate({
        sub: 1,
        tv: 2,
        scope: 'group',
        gid: 4,
        mid: 3,
        lv: 1,
      }),
    ).resolves.toEqual({
      userId: 1,
      scope: 'group',
      groupId: 4,
      memberId: 3,
    });
  });

  it.each([
    ['removed membership', null],
    [
      'linkVersion bumped (link regenerated)',
      { id: 3, userId: 1, groupId: 4, linkVersion: 2 },
    ],
    [
      'another user membership',
      { id: 3, userId: 9, groupId: 4, linkVersion: 1 },
    ],
    ['another group', { id: 3, userId: 1, groupId: 8, linkVersion: 1 }],
  ])('rejects group tokens with %s', async (_label, member) => {
    members.findOne.mockResolvedValue(member);
    await expect(
      strategy.validate({
        sub: 1,
        tv: 2,
        scope: 'group',
        gid: 4,
        mid: 3,
        lv: 1,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
