import { ConflictException, NotFoundException } from '@nestjs/common';
import { hashToken } from '@/common/utils/secure-token.util';
import { RegeneratePersonalLinkUseCase } from './regenerate-personal-link.usecase';

describe('RegeneratePersonalLinkUseCase', () => {
  const members = { findOne: jest.fn(), save: jest.fn(), count: jest.fn() };
  const users = { findOneOrFail: jest.fn() };
  const config = { get: jest.fn().mockReturnValue('http://app') };
  const useCase = new RegeneratePersonalLinkUseCase(
    members as never,
    users as never,
    config as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };
  const member = () => ({
    id: 9,
    userId: 5,
    role: 'player',
    accessTokenHash: 'old',
    accessTokenExpiresAt: null as Date | null,
    linkVersion: 1,
    createdAt: new Date(),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    members.count.mockResolvedValue(0);
  });

  it('looks the member up inside the admin group (IDOR safe) or 404', async () => {
    members.findOne.mockResolvedValue(null);
    await expect(useCase.regeneratePersonalLink(ctx, 9)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(members.findOne).toHaveBeenCalledWith({
      where: { id: 9, groupId: 2 },
    });
  });

  it('replaces the hash, sets an expiry and bumps link_version', async () => {
    const m = member();
    members.findOne.mockResolvedValue(m);
    users.findOneOrFail.mockResolvedValue({
      name: 'P',
      phone: '55',
      phoneVerifiedAt: null,
    });
    const res = await useCase.regeneratePersonalLink(ctx, 9);
    expect(m.linkVersion).toBe(2);
    expect(m.accessTokenHash).toBe(hashToken(res.token as string));
    expect(m.accessTokenExpiresAt!.getTime()).toBeGreaterThan(Date.now());
    expect(members.save).toHaveBeenCalledWith(m);
  });

  it('refuses (409) when the account already verified its phone', async () => {
    members.findOne.mockResolvedValue(member());
    users.findOneOrFail.mockResolvedValue({
      name: 'P',
      phone: '55',
      phoneVerifiedAt: new Date(),
    });
    await expect(useCase.regeneratePersonalLink(ctx, 9)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(members.save).not.toHaveBeenCalled();
  });

  it('refuses (409) when the account belongs to other groups too', async () => {
    members.findOne.mockResolvedValue(member());
    users.findOneOrFail.mockResolvedValue({
      name: 'P',
      phone: '55',
      phoneVerifiedAt: null,
    });
    members.count.mockResolvedValue(1);
    await expect(useCase.regeneratePersonalLink(ctx, 9)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(members.save).not.toHaveBeenCalled();
  });
});
