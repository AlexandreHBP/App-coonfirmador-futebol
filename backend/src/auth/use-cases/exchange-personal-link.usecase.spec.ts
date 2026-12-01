import { UnauthorizedException } from '@nestjs/common';
import { hashToken } from '@/common/utils/secure-token.util';
import { ExchangePersonalLinkUseCase } from './exchange-personal-link.usecase';

describe('ExchangePersonalLinkUseCase', () => {
  const members = { findOne: jest.fn() };
  const groups = { findOne: jest.fn() };
  const users = { findOne: jest.fn() };
  const tokens = { issueGroupSession: jest.fn() };
  const build = () =>
    new ExchangePersonalLinkUseCase(
      members as never,
      groups as never,
      users as never,
      tokens as never,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    members.findOne.mockResolvedValue({
      id: 3,
      userId: 1,
      groupId: 2,
      accessTokenExpiresAt: new Date(Date.now() + 60_000),
    });
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: null,
    });
    groups.findOne.mockResolvedValue({ id: 2 });
    tokens.issueGroupSession.mockResolvedValue({ accessToken: 'g' });
  });

  it('looks the member up by the SHA-256 of the token and issues a group session', async () => {
    const result = await build().exchangePersonalLink('tok');
    expect(members.findOne).toHaveBeenCalledWith({
      where: { accessTokenHash: hashToken('tok') },
    });
    expect(result).toEqual({ accessToken: 'g' });
  });

  it('rejects unknown or revoked links', async () => {
    members.findOne.mockResolvedValue(null);
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects an expired link', async () => {
    members.findOne.mockResolvedValue({
      id: 3,
      userId: 1,
      groupId: 2,
      accessTokenExpiresAt: new Date(Date.now() - 1000),
    });
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(tokens.issueGroupSession).not.toHaveBeenCalled();
  });

  it('rejects the link when the account already has a verified phone', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: new Date(),
    });
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(tokens.issueGroupSession).not.toHaveBeenCalled();
  });

  it('rejects inactive users', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      active: false,
      phoneVerifiedAt: null,
    });
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects when the user or group no longer exists', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: null,
    });
    groups.findOne.mockResolvedValue(null);
    await expect(build().exchangePersonalLink('tok')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
