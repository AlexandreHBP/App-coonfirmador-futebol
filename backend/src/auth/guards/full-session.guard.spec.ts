import { ForbiddenException } from '@nestjs/common';
import { FullSessionGuard } from './full-session.guard';

describe('FullSessionGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new FullSessionGuard(reflector as never);
  const ctx = (user?: unknown) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as never;

  it('lets any session through when the route does not require a full one', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(ctx({ scope: 'group' }))).toBe(true);
  });

  it('accepts a full session on a protected route', () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    expect(guard.canActivate(ctx({ scope: 'full' }))).toBe(true);
  });

  it('rejects group sessions (403) and missing users', () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    expect(() => guard.canActivate(ctx({ scope: 'group' }))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(ctx(undefined))).toThrow(ForbiddenException);
  });
});
