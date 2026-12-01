import { ConflictException } from '@nestjs/common';
import { hashToken } from '@/common/utils/secure-token.util';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import { AddMemberByPhoneUseCase } from './add-member-by-phone.usecase';

jest.mock('../helpers/group-capacity.helper');

describe('AddMemberByPhoneUseCase', () => {
  const manager = {
    findOne: jest.fn(),
    create: jest.fn((_e, v) => v),
    save: jest.fn(async (v) => ({ id: 20, createdAt: new Date(), ...v })),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const config = { get: jest.fn().mockReturnValue('http://app') };
  const build = () =>
    new AddMemberByPhoneUseCase(dataSource as never, config as never);
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };
  const dto = { name: 'Carlos', phone: '5511988880000' };

  beforeEach(() => jest.clearAllMocks());

  it('creates a new user and returns the link once (only the hash is stored)', async () => {
    manager.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    const res = await build().addMemberByPhone(ctx, dto);
    const saved = manager.save.mock.calls[1][0];
    expect(saved.accessTokenHash).toBe(hashToken(res.token as string));
    expect(saved.accessTokenExpiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(res.url).toBe(`http://app/link/${res.token}`);
    expect(res.member).toMatchObject({
      name: 'Carlos',
      phone: dto.phone,
      role: 'player',
    });
  });

  it('does NOT mint a link nor reveal the real name of an existing account', async () => {
    manager.findOne
      .mockResolvedValueOnce({ id: 77, name: 'Nome Real', phone: dto.phone })
      .mockResolvedValueOnce(null);
    const res = await build().addMemberByPhone(ctx, dto);
    const saved = manager.save.mock.calls[0][0];
    expect(saved).toMatchObject({
      userId: 77,
      accessTokenHash: null,
      accessTokenExpiresAt: null,
    });
    expect(res.token).toBeNull();
    expect(res.url).toBeNull();
    expect(res.member.name).toBe('Carlos');
    expect(JSON.stringify(res)).not.toContain('Nome Real');
  });

  it('refuses phones of soft-deleted accounts without details', async () => {
    manager.findOne.mockResolvedValueOnce({ id: 77, deletedAt: new Date() });
    await expect(build().addMemberByPhone(ctx, dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws 409 when the person is already a member', async () => {
    manager.findOne
      .mockResolvedValueOnce({ id: 77 })
      .mockResolvedValueOnce({ id: 1 });
    await expect(build().addMemberByPhone(ctx, dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('checks the member cap inside the transaction (group lock)', async () => {
    manager.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    await build().addMemberByPhone(ctx, dto);
    expect(assertGroupHasRoom).toHaveBeenCalledWith(manager, 2);
  });
});
