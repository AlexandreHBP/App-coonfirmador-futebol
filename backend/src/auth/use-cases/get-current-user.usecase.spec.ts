import { NotFoundException } from '@nestjs/common';
import { GetCurrentUserUseCase } from './get-current-user.usecase';

describe('GetCurrentUserUseCase', () => {
  const users = { findOne: jest.fn() };
  const useCase = new GetCurrentUserUseCase(users as never);

  it('returns the user with scope and groupId', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      name: 'A',
      phone: '55',
      phoneVerifiedAt: new Date(),
    });
    expect(
      await useCase.getCurrentUser({ userId: 1, scope: 'group', groupId: 4 }),
    ).toEqual({
      id: 1,
      name: 'A',
      phone: '55',
      phoneVerified: true,
      scope: 'group',
      groupId: 4,
    });
  });

  it('uses groupId null for full sessions', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      name: 'A',
      phone: '55',
      phoneVerifiedAt: null,
    });
    const res = await useCase.getCurrentUser({ userId: 1, scope: 'full' });
    expect(res.groupId).toBeNull();
    expect(res.phoneVerified).toBe(false);
  });

  it('throws 404 when the user is gone', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(
      useCase.getCurrentUser({ userId: 1, scope: 'full' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
