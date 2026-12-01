import { NotFoundException } from '@nestjs/common';
import { MarkNotificationsReadUseCase } from './mark-notifications-read.usecase';

describe('MarkNotificationsReadUseCase', () => {
  const repo = { exist: jest.fn(), update: jest.fn() };
  const useCase = new MarkNotificationsReadUseCase(repo as never);

  beforeEach(() => jest.clearAllMocks());

  it('marks an owned notification as read', async () => {
    repo.exist.mockResolvedValue(true);
    await useCase.markNotificationRead({ userId: 1, scope: 'full' }, 3);
    expect(repo.exist).toHaveBeenCalledWith({ where: { id: 3, userId: 1 } });
    expect(repo.update).toHaveBeenCalledWith(
      { id: 3, readAt: expect.anything() },
      { readAt: expect.any(Date) },
    );
  });

  it('404 for notifications of other users or other groups (group scope)', async () => {
    repo.exist.mockResolvedValue(false);
    await expect(
      useCase.markNotificationRead(
        { userId: 1, scope: 'group', groupId: 2 },
        3,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.exist).toHaveBeenCalledWith({
      where: { id: 3, userId: 1, groupId: 2 },
    });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('marks all unread as read within the scope', async () => {
    await useCase.markAllNotificationsRead({ userId: 1, scope: 'full' });
    expect(repo.update).toHaveBeenCalledWith(
      { userId: 1, readAt: expect.anything() },
      { readAt: expect.any(Date) },
    );
  });
});
