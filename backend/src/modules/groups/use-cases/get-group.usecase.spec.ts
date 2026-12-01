import { NotFoundException } from '@nestjs/common';
import { GetGroupUseCase } from './get-group.usecase';

describe('GetGroupUseCase', () => {
  const groups = { findOne: jest.fn() };
  const members = { count: jest.fn() };
  const useCase = new GetGroupUseCase(groups as never, members as never);
  const ctx = { groupId: 1, memberId: 1, userId: 1, role: 'player' as const };

  it('returns the group with my role and member count', async () => {
    groups.findOne.mockResolvedValue({
      id: 1,
      name: 'G',
      timezone: 'tz',
      inviteCodeHash: 'h',
    });
    members.count.mockResolvedValue(3);
    expect(await useCase.getGroup(ctx)).toMatchObject({
      id: 1,
      myRole: 'player',
      memberCount: 3,
      inviteEnabled: true,
    });
  });

  it('throws 404 when the group does not exist', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.getGroup(ctx)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
