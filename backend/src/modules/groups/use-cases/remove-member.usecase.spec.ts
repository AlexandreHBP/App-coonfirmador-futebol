import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { RemoveMemberUseCase } from './remove-member.usecase';

jest.mock('../helpers/group-capacity.helper');

describe('RemoveMemberUseCase', () => {
  const manager = {
    findOne: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const useCase = new RemoveMemberUseCase(dataSource as never);
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };

  beforeEach(() => jest.clearAllMocks());

  it('throws 404 for a member of another group', async () => {
    manager.findOne.mockResolvedValue(null);
    await expect(useCase.removeMember(ctx, 9)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(manager.findOne).toHaveBeenCalledWith(expect.anything(), {
      where: { id: 9, groupId: 2 },
    });
  });

  it('revokes the link and soft deletes a player', async () => {
    manager.findOne.mockResolvedValue({
      id: 9,
      role: 'player',
      linkVersion: 1,
    });
    await useCase.removeMember(ctx, 9);
    expect(manager.update).toHaveBeenCalledWith(expect.anything(), 9, {
      accessTokenHash: null,
      accessTokenExpiresAt: null,
      linkVersion: 2,
    });
    expect(manager.softDelete).toHaveBeenCalledWith(expect.anything(), 9);
  });

  it('throws 422 for the last admin', async () => {
    manager.findOne.mockResolvedValue({ id: 9, role: 'admin', linkVersion: 0 });
    manager.count.mockResolvedValue(1);
    await expect(useCase.removeMember(ctx, 9)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(manager.softDelete).not.toHaveBeenCalled();
  });

  it('removes an admin when another one exists', async () => {
    manager.findOne.mockResolvedValue({ id: 9, role: 'admin', linkVersion: 0 });
    manager.count.mockResolvedValue(2);
    await useCase.removeMember(ctx, 9);
    expect(manager.softDelete).toHaveBeenCalledWith(expect.anything(), 9);
  });
});
