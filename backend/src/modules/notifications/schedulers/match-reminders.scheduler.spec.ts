import { MatchRemindersScheduler } from './match-reminders.scheduler';

describe('MatchRemindersScheduler', () => {
  const dataSource = { query: jest.fn() };
  const queue = { add: jest.fn() };
  const scheduler = new MatchRemindersScheduler(
    dataSource as never,
    queue as never,
  );
  const due = (id: number) => ({
    id,
    reminder_at: new Date('2026-12-01T10:00:00Z'),
  });
  const markCalls = () =>
    dataSource.query.mock.calls.filter(([sql]) =>
      String(sql).startsWith('UPDATE matches'),
    );

  beforeEach(() => {
    jest.clearAllMocks();
    queue.add.mockResolvedValue(undefined);
  });

  it('does nothing when no reminder is due', async () => {
    dataSource.query.mockResolvedValueOnce([]);
    await scheduler.sweepReminders();
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('enqueues with a deterministic jobId and marks the match only AFTER enqueueing', async () => {
    const order: string[] = [];
    queue.add.mockImplementation(async () => {
      order.push('enqueue');
    });
    dataSource.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT')) return [due(7)];
      order.push('mark');
      return [];
    });
    await scheduler.sweepReminders();
    expect(queue.add).toHaveBeenCalledWith(
      'match.reminder',
      { matchId: 7 },
      { jobId: `reminder:7:${new Date('2026-12-01T10:00:00Z').getTime()}` },
    );
    expect(order).toEqual(['enqueue', 'mark']);
    expect(markCalls()[0][1]).toEqual([7]);
  });

  it('leaves a match unmarked when enqueue fails and still processes the others', async () => {
    dataSource.query.mockImplementation(async (sql: string) =>
      sql.startsWith('SELECT') ? [due(1), due(2)] : [],
    );
    queue.add
      .mockRejectedValueOnce(new Error('redis down'))
      .mockResolvedValueOnce(undefined);
    await expect(scheduler.sweepReminders()).resolves.toBeUndefined();
    expect(queue.add).toHaveBeenCalledTimes(2);
    expect(markCalls()).toHaveLength(1);
    expect(markCalls()[0][1]).toEqual([2]);
  });
});
