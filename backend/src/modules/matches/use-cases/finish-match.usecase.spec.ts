import { ConflictException, NotFoundException } from '@nestjs/common';
import { FinishMatchUseCase } from './finish-match.usecase';

describe('FinishMatchUseCase', () => {
  const matches = { findOne: jest.fn(), save: jest.fn() };
  const groups = { findOne: jest.fn() };
  const useCase = new FinishMatchUseCase(matches as never, groups as never);
  const ctx = { groupId: 2, memberId: 1, userId: 1, role: 'admin' as const };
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

  it('finishes an active match', async () => {
    matches.findOne.mockResolvedValue(match());
    expect((await useCase.finishMatch(ctx, 5)).status).toBe('finished');
  });

  it('409 when it is not scheduled', async () => {
    matches.findOne.mockResolvedValue({ ...match(), status: 'finished' });
    await expect(useCase.finishMatch(ctx, 5)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('404 when the group is missing', async () => {
    matches.findOne.mockResolvedValue(match());
    groups.findOne.mockResolvedValue(null);
    await expect(useCase.finishMatch(ctx, 5)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
