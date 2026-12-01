import { ListMyNotificationsUseCase } from './list-my-notifications.usecase';

describe('ListMyNotificationsUseCase', () => {
  const repo = { findAndCount: jest.fn(), count: jest.fn() };
  const useCase = new ListMyNotificationsUseCase(repo as never);
  const row = {
    id: 1,
    groupId: 2,
    matchId: 5,
    type: 'match_reminder',
    title: 't',
    body: 'b',
    readAt: null,
    createdAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    repo.findAndCount.mockResolvedValue([[row], 1]);
    repo.count.mockResolvedValue(1);
  });

  it('full session sees all own notifications', async () => {
    const res = await useCase.listMyNotifications(
      { userId: 1, scope: 'full' },
      { page: 1, limit: 20 },
    );
    expect(repo.findAndCount.mock.calls[0][0].where).toEqual({ userId: 1 });
    expect(res).toMatchObject({ total: 1, unreadCount: 1, page: 1, limit: 20 });
  });

  it('group session is restricted to the token group', async () => {
    await useCase.listMyNotifications(
      { userId: 1, scope: 'group', groupId: 2 },
      { page: 1, limit: 20 },
    );
    expect(repo.findAndCount.mock.calls[0][0].where).toEqual({
      userId: 1,
      groupId: 2,
    });
  });

  it('unread filter adds readAt IS NULL', async () => {
    await useCase.listMyNotifications(
      { userId: 1, scope: 'full' },
      { page: 1, limit: 20, unread: true },
    );
    expect(repo.findAndCount.mock.calls[0][0].where).toHaveProperty('readAt');
  });
});
