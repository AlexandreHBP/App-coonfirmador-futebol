import { NotifyPendingMembersUseCase } from './notify-pending-members.usecase';

describe('NotifyPendingMembersUseCase', () => {
  const matches = { findOne: jest.fn() };
  const groups = { findOne: jest.fn() };
  const members = { find: jest.fn() };
  const attendances = { find: jest.fn() };
  const dispatcher = { dispatch: jest.fn() };
  const useCase = new NotifyPendingMembersUseCase(
    matches as never,
    groups as never,
    members as never,
    attendances as never,
    dispatcher as never,
  );
  const match = {
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date('2026-12-05T23:30:00Z'),
    responseDeadlineAt: new Date('2026-12-05T21:30:00Z'),
    reminderAt: new Date('2026-12-05T18:30:00Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    matches.findOne.mockResolvedValue(match);
    groups.findOne.mockResolvedValue({
      id: 2,
      name: 'Quinta',
      timezone: 'America/Sao_Paulo',
    });
    members.find.mockResolvedValue([
      { userId: 1 },
      { userId: 2 },
      { userId: 3 },
    ]);
    attendances.find.mockResolvedValue([{ userId: 2 }]);
  });

  it('notifies only members who have not answered, with a dedupe key per reminder', async () => {
    const sent = await useCase.notifyPendingMembers(5);
    const batch = dispatcher.dispatch.mock.calls[0][0];
    expect(sent).toBe(2);
    expect(batch.map((n: { userId: number }) => n.userId)).toEqual([1, 3]);
    expect(batch[0].dedupeKey).toBe(`reminder:5:${match.reminderAt.getTime()}`);
    expect(batch[0].body).toContain('Quinta');
    expect(batch[0].body).toContain('05/12 às 20:30');
    expect(batch[0].body).toContain('Prazo até 05/12 às 18:30');
    expect(batch[0].type).toBe('match_reminder');
  });

  it('does nothing for missing, inactive or reminder-less matches', async () => {
    matches.findOne.mockResolvedValue(null);
    expect(await useCase.notifyPendingMembers(5)).toBe(0);
    matches.findOne.mockResolvedValue({ ...match, status: 'cancelled' });
    expect(await useCase.notifyPendingMembers(5)).toBe(0);
    matches.findOne.mockResolvedValue({ ...match, reminderAt: null });
    expect(await useCase.notifyPendingMembers(5)).toBe(0);
    expect(dispatcher.dispatch).not.toHaveBeenCalled();
  });

  it('does nothing when the group is gone', async () => {
    groups.findOne.mockResolvedValue(null);
    expect(await useCase.notifyPendingMembers(5)).toBe(0);
  });
});
