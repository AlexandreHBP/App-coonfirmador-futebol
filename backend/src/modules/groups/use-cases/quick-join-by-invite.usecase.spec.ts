import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import { QuickJoinByInviteUseCase } from './quick-join-by-invite.usecase';

jest.mock('../helpers/group-capacity.helper');

describe('QuickJoinByInviteUseCase', () => {
  const manager = {
    create: jest.fn((_e, v) => v),
    save: jest.fn(async (v) => ({ id: 11, ...v })),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const groups = { findOne: jest.fn() };
  const users = { findOne: jest.fn() };
  const tokens = {
    issueGroupSession: jest.fn().mockResolvedValue({ scope: 'group' }),
    issueDecoyGroupSession: jest.fn().mockResolvedValue({ scope: 'group' }),
  };
  const config = { get: jest.fn() };
  const build = () =>
    new QuickJoinByInviteUseCase(
      dataSource as never,
      groups as never,
      users as never,
      tokens as never,
      config as never,
    );
  const dto = { name: ' Zé ', phone: '5511999990000' };

  beforeEach(() => {
    jest.clearAllMocks();
    config.get.mockReturnValue('true');
    groups.findOne.mockResolvedValue({ id: 2 });
    users.findOne.mockResolvedValue(null);
  });

  it('throws 403 when INVITE_QUICK_JOIN is false', async () => {
    config.get.mockReturnValue('false');
    await expect(build().quickJoinByInvite('c', dto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('throws 404 for an invalid or expired invite', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(build().quickJoinByInvite('c', dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    groups.findOne.mockResolvedValue({
      id: 2,
      inviteExpiresAt: new Date(Date.now() - 1),
    });
    await expect(build().quickJoinByInvite('c', dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('answers the same shape for an existing phone, changing nothing (no enumeration)', async () => {
    users.findOne.mockResolvedValue({ id: 1 });
    const res = await build().quickJoinByInvite('c', dto);
    expect(res).toEqual({ scope: 'group' });
    expect(tokens.issueDecoyGroupSession).toHaveBeenCalledWith(
      'Zé',
      dto.phone,
      2,
    );
    expect(dataSource.transaction).not.toHaveBeenCalled();
    expect(tokens.issueGroupSession).not.toHaveBeenCalled();
  });

  it('falls back to the decoy when a concurrent request wins the unique phone', async () => {
    const driverError = Object.assign(new Error('dup'), { code: '23505' });
    dataSource.transaction.mockRejectedValueOnce(
      new QueryFailedError('INSERT', [], driverError),
    );
    await build().quickJoinByInvite('c', dto);
    expect(tokens.issueDecoyGroupSession).toHaveBeenCalled();
  });

  it('propagates the 422 of a full group', async () => {
    (assertGroupHasRoom as jest.Mock).mockRejectedValueOnce(new Error('full'));
    await expect(build().quickJoinByInvite('c', dto)).rejects.toThrow('full');
  });

  it('creates user + membership and issues a group session', async () => {
    const res = await build().quickJoinByInvite('c', dto);
    expect(manager.create).toHaveBeenCalledWith(expect.anything(), {
      name: 'Zé',
      phone: dto.phone,
      active: true,
    });
    expect(tokens.issueGroupSession).toHaveBeenCalledWith(
      expect.objectContaining({ id: 11 }),
      expect.objectContaining({ groupId: 2, role: 'player' }),
    );
    expect(res).toEqual({ scope: 'group' });
  });
});
