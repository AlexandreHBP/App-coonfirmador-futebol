import { NotificationsProcessor } from './notifications.processor';

describe('NotificationsProcessor', () => {
  const pending = { notifyPendingMembers: jest.fn() };
  const timeChanged = { notifyMatchTimeChanged: jest.fn() };
  const cancelled = { notifyMatchCancelled: jest.fn() };
  const processor = new NotificationsProcessor(
    pending as never,
    timeChanged as never,
    cancelled as never,
  );
  const job = (data: unknown) => ({ id: 'j1', name: 'n', data }) as never;

  beforeEach(() => jest.clearAllMocks());

  it('routes reminder jobs to NotifyPendingMembers with the matchId', async () => {
    await processor.handleReminder(job({ matchId: 5 }));
    expect(pending.notifyPendingMembers).toHaveBeenCalledWith(5);
  });

  it('routes time-changed and cancelled jobs with their payload', async () => {
    const payload = { matchId: 5, actorUserId: 1 };
    await processor.handleTimeChanged(job(payload));
    await processor.handleCancelled(job(payload));
    expect(timeChanged.notifyMatchTimeChanged).toHaveBeenCalledWith(payload);
    expect(cancelled.notifyMatchCancelled).toHaveBeenCalledWith(payload);
  });

  it('lets failures bubble so Bull can retry the job', async () => {
    pending.notifyPendingMembers.mockRejectedValueOnce(new Error('boom'));
    await expect(processor.handleReminder(job({ matchId: 5 }))).rejects.toThrow(
      'boom',
    );
  });
});
