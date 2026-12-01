import { GetCurrentMatchUseCase } from './get-current-match.usecase';

describe('GetCurrentMatchUseCase', () => {
  it('builds the summary of the scheduled match of the group in the context', async () => {
    const matches = { findOne: jest.fn().mockResolvedValue({ id: 5 }) };
    const build = { buildMatchSummary: jest.fn().mockResolvedValue('summary') };
    const ctx = { groupId: 2 } as never;
    const res = await new GetCurrentMatchUseCase(
      matches as never,
      build as never,
    ).getCurrentMatch(ctx);
    expect(matches.findOne).toHaveBeenCalledWith({
      where: { groupId: 2, status: 'scheduled' },
    });
    expect(build.buildMatchSummary).toHaveBeenCalledWith(ctx, { id: 5 });
    expect(res).toBe('summary');
  });
});
