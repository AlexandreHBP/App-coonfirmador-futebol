import { ConflictException, NotFoundException } from '@nestjs/common';
import { CancelMatchUseCase } from './cancel-match.usecase';

describe('CancelMatchUseCase', () => {
  const matches = { findOne: jest.fn(), save: jest.fn() };
  const groups = { findOne: jest.fn() };
  const enqueue = { enqueueCancelled: jest.fn() };
  const useCase = new CancelMatchUseCase(
    matches as never,
    groups as never,
    enqueue as never,
  );
  const ctx = { groupId: 2, memberId: 1, userId: 9, role: 'admin' as const };
  const match = () => ({
    id: 5,
    groupId: 2,
    status: 'scheduled',
    scheduledAt: new Date(),
    responseDeadlineAt: new Date(),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    groups.findOne.mockResolvedValue({ timezone: 'tz' });
  });

  it('cancels and enqueues the notification after saving', async () => {
    matches.findOne.mockResolvedValue(match());
    const res = await useCase.cancelMatch(ctx, 5);
    expect(res.status).toBe('cancelled');
    expect(matches.save.mock.invocationCallOrder[0]).toBeLessThan(
      enqueue.enqueueCancelled.mock.invocationCallOrder[0],
    );
    expect(enqueue.enqueueCancelled).toHaveBeenCalledWith({
      matchId: 5,
      actorUserId: 9,
    });
  });

  it('409 when not scheduled', async () => {
    matches.findOne.mockResolvedValue({ ...match(), status: 'cancelled' });
    await expect(useCase.cancelMatch(ctx, 5)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(enqueue.enqueueCancelled).not.toHaveBeenCalled();
  });

  it('404 when the group is missing', async () => {
    matches.findOne.mockResolvedValue(match());
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.cancelMatch(ctx, 5)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
