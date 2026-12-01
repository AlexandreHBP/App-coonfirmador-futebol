import { NotifyMatchTimeChangedUseCase } from './notify-match-time-changed.usecase';

describe('NotifyMatchTimeChangedUseCase', () => {
  const matches = { findOne: jest.fn() };
  const groups = { findOne: jest.fn() };
  const members = { find: jest.fn() };
  const dispatcher = { dispatch: jest.fn() };
  const useCase = new NotifyMatchTimeChangedUseCase(
    matches as never,
    groups as never,
    members as never,
    dispatcher as never,
  );
  const payload = {
    matchId: 5,
    oldScheduledAt: '2026-12-05T23:30:00Z',
    newScheduledAt: '2026-12-06T00:30:00Z',
    actorUserId: 1,
    changeId: 99,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    matches.findOne.mockResolvedValue({ id: 5, groupId: 2 });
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
  });

  it('notifies all active members except the author, old -> new in group timezone', async () => {
    const n = await useCase.notifyMatchTimeChanged(payload);
    const batch = dispatcher.dispatch.mock.calls[0][0];
    expect(n).toBe(2);
    expect(batch.map((x: { userId: number }) => x.userId)).toEqual([2, 3]);
    expect(batch[0]).toMatchObject({
      type: 'match_time_changed',
      dedupeKey: 'time:5:99',
    });
    expect(batch[0].body).toContain('05/12 às 20:30 para 05/12 às 21:30');
  });

  it('returns 0 when match or group no longer exist', async () => {
    matches.findOne.mockResolvedValue(null);
    expect(await useCase.notifyMatchTimeChanged(payload)).toBe(0);
    matches.findOne.mockResolvedValue({ id: 5, groupId: 2 });
    groups.findOne.mockResolvedValue(null);
    expect(await useCase.notifyMatchTimeChanged(payload)).toBe(0);
  });
});
