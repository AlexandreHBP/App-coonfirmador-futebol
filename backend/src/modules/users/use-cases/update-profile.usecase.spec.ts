import { NotFoundException } from '@nestjs/common';
import { UpdateProfileUseCase } from './update-profile.usecase';

describe('UpdateProfileUseCase', () => {
  const users = { findOne: jest.fn(), save: jest.fn() };
  const useCase = new UpdateProfileUseCase(users as never);

  it('trims and saves the new name', async () => {
    const user = { id: 1, name: 'A', phone: '55', phoneVerifiedAt: null };
    users.findOne.mockResolvedValue(user);
    const res = await useCase.updateProfile(1, { name: ' Novo ' });
    expect(res.name).toBe('Novo');
    expect(users.save).toHaveBeenCalledWith(user);
  });

  it('throws 404 when the user does not exist', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(
      useCase.updateProfile(1, { name: 'x' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
