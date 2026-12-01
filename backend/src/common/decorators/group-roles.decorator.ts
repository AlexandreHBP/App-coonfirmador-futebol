/**
 * Authorization metadata for routes with :groupId.
 * @GroupMember() = any active member of the group; @GroupRoles('admin') = admin of THAT group.
 */
import { SetMetadata } from '@nestjs/common';
import { MemberRoleValue } from '../types/group-membership-context';

export const GROUP_ROLES_KEY = 'groupRoles';
export const GroupRoles = (...roles: MemberRoleValue[]) =>
  SetMetadata(GROUP_ROLES_KEY, roles);
export const GroupMember = () => GroupRoles('admin', 'player');
