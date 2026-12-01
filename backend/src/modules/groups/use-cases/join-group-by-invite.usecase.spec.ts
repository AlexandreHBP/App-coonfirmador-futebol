import { NotFoundException } from '@nestjs/common';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import { JoinGroupByInviteUseCase } from './join-group-by-invite.usecase';

jest.mock('../helpers/group-capacity.helper');

describe('JoinGroupByInviteUseCase', () => {
  const groups = { findOne: jest.fn() };
  const manager = {
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn((_e, v) => v),
    save: jest.fn(async (v) => ({ id: 1, ...v })),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const useCase = new JoinGroupByInviteUseCase(
    dataSource as never,
    groups as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    groups.findOne.mockResolvedValue({ id: 2, name: 'G', timezone: 'tz' });
  });

  it('throws 404 for an invalid code', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.joinGroupByInvite(1, 'c')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('throws 404 for an expired invite', async () => {
    groups.findOne.mockResolvedValue({
      id: 2,
      inviteExpiresAt: new Date(Date.now() - 1000),
    });
    await expect(useCase.joinGroupByInvite(1, 'c')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('adds the user as player under the group lock', async () => {
    manager.findOne.mockResolvedValue(null);
    (assertGroupHasRoom as jest.Mock).mockResolvedValue(3);
    const res = await useCase.joinGroupByInvite(1, 'c');
    expect(manager.save).toHaveBeenCalled();
    expect(res).toMatchObject({ myRole: 'player', memberCount: 4 });
  });

  it('is idempotent for existing members', async () => {
    manager.findOne.mockResolvedValue({ role: 'admin' });
    manager.count.mockResolvedValue(3);
    const res = await useCase.joinGroupByInvite(1, 'c');
    expect(manager.save).not.toHaveBeenCalled();
    expect(res).toMatchObject({ myRole: 'admin', memberCount: 3 });
  });

  it('propagates the 422 raised when the group is full', async () => {
    manager.findOne.mockResolvedValue(null);
    (assertGroupHasRoom as jest.Mock).mockRejectedValue(new Error('full'));
    await expect(useCase.joinGroupByInvite(1, 'c')).rejects.toThrow('full');
  });
});
