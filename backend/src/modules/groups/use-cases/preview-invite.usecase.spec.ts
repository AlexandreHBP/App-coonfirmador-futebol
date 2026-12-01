import { NotFoundException } from '@nestjs/common';
import { hashToken } from '@/common/utils/secure-token.util';
import { PreviewInviteUseCase } from './preview-invite.usecase';

describe('PreviewInviteUseCase', () => {
  const groups = { findOne: jest.fn() };
  const members = { count: jest.fn() };
  const useCase = new PreviewInviteUseCase(groups as never, members as never);

  it('returns group name and member count by code hash', async () => {
    groups.findOne.mockResolvedValue({ id: 1, name: 'Racha' });
    members.count.mockResolvedValue(8);
    expect(await useCase.previewInvite('code')).toEqual({
      groupName: 'Racha',
      memberCount: 8,
    });
    expect(groups.findOne).toHaveBeenCalledWith({
      where: { inviteCodeHash: hashToken('code') },
    });
  });

  it('throws 404 for an invalid code', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.previewInvite('x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
