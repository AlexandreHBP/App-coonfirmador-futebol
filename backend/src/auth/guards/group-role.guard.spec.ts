import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { GroupRoleGuard } from './group-role.guard';

describe('GroupRoleGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const members = { findOne: jest.fn() };
  const groups = { findOne: jest.fn() };
  const guard = new GroupRoleGuard(
    reflector as never,
    members as never,
    groups as never,
  );
  const run = (user: unknown, groupId = '2') => {
    const request: Record<string, unknown> = { user, params: { groupId } };
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    };
    return { request, result: guard.canActivate(context as never) };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    reflector.getAllAndOverride.mockReturnValue(['admin']);
    members.findOne.mockResolvedValue({
      id: 5,
      userId: 1,
      role: 'admin',
    });
    groups.findOne.mockResolvedValue({ id: 2 });
  });

  it('skips routes without @GroupRoles', async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    await expect(run({ userId: 1, scope: 'full' }).result).resolves.toBe(true);
    expect(members.findOne).not.toHaveBeenCalled();
  });

  it('sets req.membership from the validated membership (never the body)', async () => {
    const { request, result } = run({ userId: 1, scope: 'full' });
    await expect(result).resolves.toBe(true);
    expect(request.membership).toEqual({
      groupId: 2,
      memberId: 5,
      userId: 1,
      role: 'admin',
    });
  });

  it('returns 404 for invalid group ids', async () => {
    await expect(
      run({ userId: 1, scope: 'full' }, 'abc').result,
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      run({ userId: 1, scope: 'full' }, '0').result,
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 404 when a group token targets another group', async () => {
    await expect(
      run({ userId: 1, scope: 'group', groupId: 9, memberId: 5 }).result,
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(members.findOne).not.toHaveBeenCalled();
  });

  it('returns 404 for non-members (soft-deleted members are not found)', async () => {
    members.findOne.mockResolvedValue(null);
    await expect(
      run({ userId: 1, scope: 'full' }).result,
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 404 when the group token memberId does not match', async () => {
    await expect(
      run({ userId: 1, scope: 'group', groupId: 2, memberId: 77 }).result,
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 403 when a player hits an admin route', async () => {
    members.findOne.mockResolvedValue({ id: 5, userId: 1, role: 'player' });
    await expect(
      run({ userId: 1, scope: 'full' }).result,
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
