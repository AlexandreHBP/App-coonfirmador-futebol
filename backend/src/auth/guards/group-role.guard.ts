/**
 * Per-group authorization (admin is NOT global). For routes with @GroupMember()/@GroupRoles():
 *  - 'group' token for another group -> 404
 *  - not an active member of :groupId -> 404 (does not reveal the group exists)
 *  - role not allowed -> 403
 * On success sets req.membership; use-cases take groupId from there.
 */
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GROUP_ROLES_KEY } from '@/common/decorators/group-roles.decorator';
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import {
  GroupMembershipContext,
  MemberRoleValue,
} from '@/common/types/group-membership-context';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Group } from '@/modules/groups/entities/group.entity';

@Injectable()
export class GroupRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<MemberRoleValue[]>(
      GROUP_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles) return true;

    const request = context.switchToHttp().getRequest<{
      user: AuthenticatedUser;
      params: Record<string, string>;
      membership?: GroupMembershipContext;
    }>();
    const groupId = Number(request.params.groupId);
    const notFound = new NotFoundException('Grupo não encontrado');
    if (!Number.isInteger(groupId) || groupId <= 0) throw notFound;
    if (request.user.scope === 'group' && request.user.groupId !== groupId)
      throw notFound;

    const member = await this.memberRepository.findOne({
      where: { groupId, userId: request.user.userId },
    });
    const group = member
      ? await this.groupRepository.findOne({ where: { id: groupId } })
      : null;
    if (!member || !group) throw notFound;
    if (request.user.scope === 'group' && request.user.memberId !== member.id)
      throw notFound;

    if (!roles.includes(member.role)) {
      throw new ForbiddenException('Apenas administradores do grupo');
    }
    request.membership = {
      groupId,
      memberId: member.id,
      userId: member.userId,
      role: member.role,
    };
    return true;
  }
}
