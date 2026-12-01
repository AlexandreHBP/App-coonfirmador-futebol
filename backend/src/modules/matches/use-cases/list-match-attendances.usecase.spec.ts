import { ListMatchAttendancesUseCase } from './list-match-attendances.usecase';

describe('ListMatchAttendancesUseCase', () => {
  it('lists every active member, marking unanswered ones as pending', async () => {
    const matches = { findOne: jest.fn().mockResolvedValue({ id: 5 }) };
    const members = {
      find: jest.fn().mockResolvedValue([
        { userId: 1, user: { name: 'A', phone: '551' } },
        { userId: 2, user: { name: 'B', phone: '552' } },
      ]),
    };
    const attendances = {
      find: jest
        .fn()
        .mockResolvedValue([
          { userId: 1, status: 'going', guestsCount: 2, goalkeeperSlot: 1 },
        ]),
    };

    const res = await new ListMatchAttendancesUseCase(
      matches as never,
      attendances as never,
      members as never,
    ).listMatchAttendances({ groupId: 2 } as never, 5);

    expect(res).toEqual([
      {
        userId: 1,
        name: 'A',
        phone: '551',
        status: 'going',
        guestsCount: 2,
        goalkeeperSlot: 1,
      },
      {
        userId: 2,
        name: 'B',
        phone: '552',
        status: 'pending',
        guestsCount: 0,
        goalkeeperSlot: null,
      },
    ]);
  });
});
