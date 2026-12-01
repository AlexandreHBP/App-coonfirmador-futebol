import { ConflictException, NotFoundException } from '@nestjs/common';
import dayjs from '@/common/utils/dayjs';
import { assertCanChange, canChangeAs, loadGroupMatch } from './match-access';

const match = (over = {}) =>
  ({
    status: 'scheduled',
    scheduledAt: new Date('2026-12-02T20:00:00Z'),
    responseDeadlineAt: new Date('2026-12-02T18:00:00Z'),
    ...over,
  }) as never;

describe('match-access', () => {
  it('loadGroupMatch queries by (id, groupId) and 404s otherwise', async () => {
    const repo = { findOne: jest.fn().mockResolvedValue(null) };
    await expect(loadGroupMatch(repo as never, 2, 7)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 7, groupId: 2 } });
    repo.findOne.mockResolvedValue({ id: 7 });
    await expect(loadGroupMatch(repo as never, 2, 7)).resolves.toEqual({
      id: 7,
    });
  });

  it('player window ends at the deadline, admin window at kickoff', () => {
    const between = dayjs.utc('2026-12-02T19:00:00Z');
    expect(canChangeAs(match(), 'player', between)).toBe(false);
    expect(canChangeAs(match(), 'admin', between)).toBe(true);
    expect(
      canChangeAs(match(), 'admin', dayjs.utc('2026-12-02T20:00:01Z')),
    ).toBe(false);
  });

  it('assertCanChange gives role specific 409 messages', () => {
    const now = dayjs.utc('2026-12-02T19:00:00Z');
    expect(() => assertCanChange(match(), 'player', now)).toThrow(
      'Prazo para alterar',
    );
    expect(() =>
      assertCanChange(match(), 'admin', dayjs.utc('2026-12-02T21:00:00Z')),
    ).toThrow('O jogo já começou');
    expect(() =>
      assertCanChange(match({ status: 'cancelled' }), 'admin', now),
    ).toThrow(ConflictException);
    expect(() => assertCanChange(match(), 'admin', now)).not.toThrow();
  });
});
