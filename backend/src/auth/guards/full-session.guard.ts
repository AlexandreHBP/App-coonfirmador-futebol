/** Rejects 'group' scoped tokens on routes marked with @RequireFullSession(). */
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_FULL_SESSION_KEY } from '@/common/decorators/require-full-session.decorator';
import { AuthenticatedUser } from '@/common/types/authenticated-user';

@Injectable()
export class FullSessionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_FULL_SESSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) return true;
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    if (user?.scope !== 'full') {
      throw new ForbiddenException('Confirme seu telefone para acessar');
    }
    return true;
  }
}
