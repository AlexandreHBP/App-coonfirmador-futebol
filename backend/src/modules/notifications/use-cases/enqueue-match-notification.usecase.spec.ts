import { EnqueueMatchNotificationUseCase } from './enqueue-match-notification.usecase';

describe('EnqueueMatchNotificationUseCase', () => {
  const queue = { add: jest.fn() };
  const useCase = new EnqueueMatchNotificationUseCase(queue as never);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('enqueues time-changed with a unique jobId', async () => {
    await useCase.enqueueTimeChanged({
      matchId: 5,
      oldScheduledAt: 'a',
      newScheduledAt: 'b',
      actorUserId: 1,
    });
    const t = Date.now();
    expect(queue.add).toHaveBeenCalledWith(
      'match.time-changed',
      expect.objectContaining({ matchId: 5, changeId: t }),
      { jobId: `time:5:${t}` },
    );
  });

  it('enqueues cancellation', async () => {
    await useCase.enqueueCancelled({ matchId: 5, actorUserId: 1 });
    expect(queue.add).toHaveBeenCalledWith(
      'match.cancelled',
      expect.anything(),
      { jobId: `cancel:5:${Date.now()}` },
    );
  });

  it('never throws when the queue is down', async () => {
    queue.add.mockRejectedValue(new Error('redis'));
    await expect(
      useCase.enqueueCancelled({ matchId: 5, actorUserId: 1 }),
    ).resolves.toBeUndefined();
  });
});
