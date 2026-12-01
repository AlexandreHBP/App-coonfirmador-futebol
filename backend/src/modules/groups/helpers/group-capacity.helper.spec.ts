import { UnprocessableEntityException } from '@nestjs/common';
import { assertGroupHasRoom } from './group-capacity.helper';

describe('assertGroupHasRoom', () => {
  const qb = {
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    setLock: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };
  const manager = { createQueryBuilder: jest.fn(() => qb), count: jest.fn() };

  it('locks the group row and returns the current count', async () => {
    manager.count.mockResolvedValue(10);
    await expect(assertGroupHasRoom(manager as never, 2)).resolves.toBe(10);
    expect(qb.setLock).toHaveBeenCalledWith('pessimistic_write');
  });

  it('throws 422 at the member cap', async () => {
    manager.count.mockResolvedValue(500);
    await expect(
      assertGroupHasRoom(manager as never, 2),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});
