import { LogoutAllSessionsUseCase } from './logout-all-sessions.usecase';

describe('LogoutAllSessionsUseCase', () => {
  it('bumps token_version atomically for the user', async () => {
    const users = { increment: jest.fn() };
    await new LogoutAllSessionsUseCase(users as never).logoutAllSessions(7);
    expect(users.increment).toHaveBeenCalledWith({ id: 7 }, 'tokenVersion', 1);
  });
});
