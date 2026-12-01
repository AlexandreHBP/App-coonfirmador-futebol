import { UnprocessableEntityException } from '@nestjs/common';
import { CreateGroupUseCase } from './create-group.usecase';

describe('CreateGroupUseCase', () => {
  const manager = {
    create: jest.fn((_e, v) => v),
    save: jest.fn(async (v) => ({ id: 5, ...v })),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const groups = { count: jest.fn() };
  const config = { get: jest.fn((_k: string, d: string) => d) };
  const build = () =>
    new CreateGroupUseCase(
      dataSource as never,
      groups as never,
      config as never,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    groups.count.mockResolvedValue(0);
  });

  it('creates the group and makes the creator admin in one transaction, using env defaults', async () => {
    const res = await build().createGroup(1, { name: ' Racha ' });
    expect(res).toMatchObject({
      id: 5,
      name: 'Racha',
      myRole: 'admin',
      memberCount: 1,
      defaultDeadlineMinutes: 120,
      defaultReminderMinutes: 180,
    });
    expect(manager.save).toHaveBeenCalledTimes(2);
    expect(manager.create).toHaveBeenLastCalledWith(expect.anything(), {
      groupId: 5,
      userId: 1,
      role: 'admin',
    });
  });

  it('respects explicit values', async () => {
    const res = await build().createGroup(1, {
      name: 'R',
      timezone: 'America/Manaus',
      defaultLocation: ' Quadra ',
      defaultDeadlineMinutes: 30,
      defaultReminderMinutes: 60,
    });
    expect(res).toMatchObject({
      timezone: 'America/Manaus',
      defaultLocation: 'Quadra',
      defaultDeadlineMinutes: 30,
      defaultReminderMinutes: 60,
    });
  });

  it('throws 422 at the creation limit', async () => {
    groups.count.mockResolvedValue(20);
    await expect(build().createGroup(1, { name: 'R' })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });
});
