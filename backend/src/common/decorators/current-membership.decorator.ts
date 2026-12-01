/** Injects the membership resolved by GroupRoleGuard (req.membership). */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GroupMembershipContext } from '../types/group-membership-context';

export const CurrentMembership = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): GroupMembershipContext =>
    ctx.switchToHttp().getRequest<{ membership: GroupMembershipContext }>()
      .membership,
);
