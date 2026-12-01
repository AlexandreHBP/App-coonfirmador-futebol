/** Returns the group (and my role) for the current membership. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { GroupResponseDto } from '../dto/group-response.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';
import { GetGroup } from './interfaces';

@Injectable()
export class GetGroupUseCase implements GetGroup {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async getGroup(ctx: GroupMembershipContext): Promise<GroupResponseDto> {
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');
    const memberCount = await this.memberRepository.count({
      where: { groupId: ctx.groupId },
    });
    return GroupResponseDto.from(group, ctx.role as MemberRole, memberCount);
  }
}
