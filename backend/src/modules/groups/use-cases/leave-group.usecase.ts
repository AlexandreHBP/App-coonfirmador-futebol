/** A member leaves the group (same rules as removal, including the last-admin guard). */
import { Injectable } from '@nestjs/common';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { RemoveMemberUseCase } from './remove-member.usecase';
import { LeaveGroup } from './interfaces';

@Injectable()
export class LeaveGroupUseCase implements LeaveGroup {
  constructor(private readonly removeMemberUseCase: RemoveMemberUseCase) {}

  async leaveGroup(ctx: GroupMembershipContext): Promise<void> {
    await this.removeMemberUseCase.removeMember(ctx, ctx.memberId);
  }
}
