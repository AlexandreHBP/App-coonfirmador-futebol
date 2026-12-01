/** Segregated contracts of the groups use-cases (one public method each). */
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Paginated } from '@/common/dto/pagination.dto';
import { AuthResponseDto } from '@/auth/dto/auth-response.dto';
import { CreateGroupDto, UpdateGroupDto } from '../dto/create-group.dto';
import { GroupResponseDto } from '../dto/group-response.dto';
import {
  InviteCodeResponseDto,
  InvitePreviewResponseDto,
} from '../dto/invite.dto';
import { QuickJoinDto } from '../dto/join-group.dto';
import {
  CreateMemberDto,
  MemberResponseDto,
  PersonalLinkResponseDto,
  UpdateMemberDto,
} from '../dto/member.dto';
import { MyGroupItemResponseDto } from '../dto/my-group-item.dto';

export interface CreateGroup {
  createGroup(userId: number, dto: CreateGroupDto): Promise<GroupResponseDto>;
}
export interface ListMyGroups {
  listMyGroups(
    userId: number,
    page: number,
    limit: number,
  ): Promise<Paginated<MyGroupItemResponseDto>>;
}
export interface GetGroup {
  getGroup(ctx: GroupMembershipContext): Promise<GroupResponseDto>;
}
export interface UpdateGroup {
  updateGroup(
    ctx: GroupMembershipContext,
    dto: UpdateGroupDto,
  ): Promise<GroupResponseDto>;
}
export interface RegenerateInviteCode {
  regenerateInviteCode(
    ctx: GroupMembershipContext,
  ): Promise<InviteCodeResponseDto>;
}
export interface DisableInviteCode {
  disableInviteCode(ctx: GroupMembershipContext): Promise<void>;
}
export interface PreviewInvite {
  previewInvite(code: string): Promise<InvitePreviewResponseDto>;
}
export interface JoinGroupByInvite {
  joinGroupByInvite(userId: number, code: string): Promise<GroupResponseDto>;
}
export interface QuickJoinByInvite {
  quickJoinByInvite(code: string, dto: QuickJoinDto): Promise<AuthResponseDto>;
}
export interface AddMemberByPhone {
  addMemberByPhone(
    ctx: GroupMembershipContext,
    dto: CreateMemberDto,
  ): Promise<PersonalLinkResponseDto>;
}
export interface ListMembers {
  listMembers(ctx: GroupMembershipContext): Promise<MemberResponseDto[]>;
}
export interface UpdateMember {
  updateMember(
    ctx: GroupMembershipContext,
    memberId: number,
    dto: UpdateMemberDto,
  ): Promise<MemberResponseDto>;
}
export interface RemoveMember {
  removeMember(ctx: GroupMembershipContext, memberId: number): Promise<void>;
}
export interface LeaveGroup {
  leaveGroup(ctx: GroupMembershipContext): Promise<void>;
}
export interface RegeneratePersonalLink {
  regeneratePersonalLink(
    ctx: GroupMembershipContext,
    memberId: number,
  ): Promise<PersonalLinkResponseDto>;
}
