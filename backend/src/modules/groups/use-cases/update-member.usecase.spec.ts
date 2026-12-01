import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { UpdateMemberUseCase } from './update-member.usecase';

jest.mock('../helpers/group-capacity.helper');

describe('UpdateMemberUseCase', () => {
  const members = { findOne: jest.fn() };
  const manager = { count: jest.fn(), update: jest.fn() };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const useCase = new UpdateMemberUseCase(
    dataSource as never,
    members as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };
  const member = (role: string) => ({
    id: 9,
    userId: 5,
    role,
    accessTokenHash: null,
    createdAt: new Date(),
    user: { name: 'P', phone: '55' },
  });

  beforeEach(() => jest.clearAllMocks());

  it('throws 404 for a member outside the group', async () => {
    members.findOne.mockResolvedValue(null);
    await expect(
      useCase.updateMember(ctx, 9, { role: 'admin' as never }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('promotes a player', async () => {
    members.findOne.mockResolvedValue(member('player'));
    const res = await useCase.updateMember(ctx, 9, { role: 'admin' as never });
    expect(res.role).toBe('admin');
    expect(manager.update).toHaveBeenCalledWith(expect.anything(), 9, {
      role: 'admin',
    });
  });

  it('does nothing when the role is unchanged or missing', async () => {
    members.findOne.mockResolvedValue(member('player'));
    await useCase.updateMember(ctx, 9, {});
    await useCase.updateMember(ctx, 9, { role: 'player' as never });
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('throws 422 when demoting the last admin', async () => {
    members.findOne.mockResolvedValue(member('admin'));
    manager.count.mockResolvedValue(1);
    await expect(
      useCase.updateMember(ctx, 9, { role: 'player' as never }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('demotes an admin when another admin exists', async () => {
    members.findOne.mockResolvedValue(member('admin'));
    manager.count.mockResolvedValue(2);
    const res = await useCase.updateMember(ctx, 9, { role: 'player' as never });
    expect(res.role).toBe('player');
  });
});
