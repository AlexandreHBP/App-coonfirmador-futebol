import { NotFoundException } from '@nestjs/common';
import { GetMatchSummaryUseCase } from './get-match-summary.usecase';

describe('GetMatchSummaryUseCase', () => {
  const matches = { findOne: jest.fn() };
  const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
  const useCase = new GetMatchSummaryUseCase(matches as never, build as never);

  it('returns the summary of a match of the group', async () => {
    matches.findOne.mockResolvedValue({ id: 5 });
    expect(await useCase.getMatchSummary({ groupId: 2 } as never, 5)).toBe(
      'summary',
    );
  });

  it('404 for a match of another group (isolation)', async () => {
    matches.findOne.mockResolvedValue(null);
    await expect(
      useCase.getMatchSummary({ groupId: 3 } as never, 5),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(matches.findOne).toHaveBeenCalledWith({
      where: { id: 5, groupId: 3 },
    });
  });
});
