import { NotFoundException } from '@nestjs/common';
import { UpdateGroupUseCase } from './update-group.usecase';

describe('UpdateGroupUseCase', () => {
  const groups = { findOne: jest.fn(), save: jest.fn() };
  const members = { count: jest.fn().mockResolvedValue(2) };
  const useCase = new UpdateGroupUseCase(groups as never, members as never);
  const ctx = { groupId: 1, memberId: 1, userId: 1, role: 'admin' as const };

  it('applies only the provided fields', async () => {
    const group = {
      id: 1,
      name: 'Old',
      timezone: 'tz',
      defaultLocation: 'x',
      defaultDeadlineMinutes: 120,
      defaultReminderMinutes: 180,
      inviteCodeHash: null,
    };
    groups.findOne.mockResolvedValue(group);
    const res = await useCase.updateGroup(ctx, {
      name: ' New ',
      timezone: 'America/Manaus',
      defaultLocation: '  ',
      defaultDeadlineMinutes: 60,
      defaultReminderMinutes: 90,
    });
    expect(group).toMatchObject({
      name: 'New',
      timezone: 'America/Manaus',
      defaultLocation: null,
      defaultDeadlineMinutes: 60,
      defaultReminderMinutes: 90,
    });
    expect(res.memberCount).toBe(2);
  });

  it('keeps fields untouched when the dto is empty', async () => {
    const group = {
      id: 1,
      name: 'Old',
      timezone: 'tz',
      defaultLocation: 'x',
      defaultDeadlineMinutes: 120,
      defaultReminderMinutes: 180,
      inviteCodeHash: null,
    };
    groups.findOne.mockResolvedValue(group);
    await useCase.updateGroup(ctx, {});
    expect(group.name).toBe('Old');
  });

  it('throws 404 when the group is missing', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.updateGroup(ctx, {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
