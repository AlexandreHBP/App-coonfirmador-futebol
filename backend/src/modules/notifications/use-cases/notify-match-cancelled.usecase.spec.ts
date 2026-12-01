import { NotifyMatchCancelledUseCase } from './notify-match-cancelled.usecase';

describe('NotifyMatchCancelledUseCase', () => {
  const matches = { findOne: jest.fn() };
  const groups = { findOne: jest.fn() };
  const members = { find: jest.fn() };
  const dispatcher = { dispatch: jest.fn() };
  const useCase = new NotifyMatchCancelledUseCase(
    matches as never,
    groups as never,
    members as never,
    dispatcher as never,
  );
  const payload = { matchId: 5, actorUserId: 1, changeId: 7 };

  beforeEach(() => {
    jest.clearAllMocks();
    matches.findOne.mockResolvedValue({
      id: 5,
      groupId: 2,
      scheduledAt: new Date('2026-12-05T23:30:00Z'),
    });
    groups.findOne.mockResolvedValue({
      id: 2,
      name: 'Quinta',
      timezone: 'America/Sao_Paulo',
    });
    members.find.mockResolvedValue([{ userId: 1 }, { userId: 2 }]);
  });

  it('notifies everyone but the author', async () => {
    expect(await useCase.notifyMatchCancelled(payload)).toBe(1);
    expect(dispatcher.dispatch.mock.calls[0][0]).toEqual([
      expect.objectContaining({
        userId: 2,
        type: 'match_cancelled',
        dedupeKey: 'cancel:5:7',
      }),
    ]);
  });

  it('returns 0 when match or group are gone', async () => {
    matches.findOne.mockResolvedValue(null);
    expect(await useCase.notifyMatchCancelled(payload)).toBe(0);
    matches.findOne.mockResolvedValue({
      id: 5,
      groupId: 2,
      scheduledAt: new Date(),
    });
    groups.findOne.mockResolvedValue(null);
    expect(await useCase.notifyMatchCancelled(payload)).toBe(0);
  });
});
