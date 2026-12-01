/**
 * Membership resolved by GroupRoleGuard for routes with :groupId.
 * The groupId used by use-cases ALWAYS comes from here, never from the request body.
 */
export type MemberRoleValue = 'admin' | 'player';

export interface GroupMembershipContext {
  groupId: number;
  memberId: number;
  userId: number;
  role: MemberRoleValue;
}
