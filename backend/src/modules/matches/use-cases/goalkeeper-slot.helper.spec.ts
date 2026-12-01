import { ConflictException } from '@nestjs/common';
import { saveGoalkeeperSlot } from './goalkeeper-slot.helper';

describe('saveGoalkeeperSlot', () => {
  it('upserts as going with the slot (and guests when given)', async () => {
    const repo = { upsert: jest.fn() };
    await saveGoalkeeperSlot(repo as never, 1, 2, 1, null, 3);
    expect(repo.upsert).toHaveBeenCalledWith(
      {
        matchId: 1,
        userId: 2,
        status: 'going',
        goalkeeperSlot: 1,
        updatedByUserId: null,
        guestsCount: 3,
      },
      ['matchId', 'userId'],
    );
  });

  it('turns unique violations into 409 naming the holder (or no name)', async () => {
    const repo = {
      upsert: jest.fn().mockRejectedValue({ code: '23505' }),
      findOne: jest.fn().mockResolvedValue({ user: { name: 'Carlos' } }),
    };
    await expect(
      saveGoalkeeperSlot(repo as never, 1, 2, 2, null),
    ).rejects.toThrow('Vaga de Goleiro 2 já ocupada por Carlos');
    repo.findOne.mockResolvedValue(null);
    await expect(
      saveGoalkeeperSlot(repo as never, 1, 2, 2, null),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows other errors', async () => {
    const repo = { upsert: jest.fn().mockRejectedValue(new Error('boom')) };
    await expect(
      saveGoalkeeperSlot(repo as never, 1, 2, 1, null),
    ).rejects.toThrow('boom');
  });
});
