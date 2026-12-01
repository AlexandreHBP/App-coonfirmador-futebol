/** Admin updates name, timezone, default location and default deadlines. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { UpdateGroupDto } from '../dto/create-group.dto';
import { GroupResponseDto } from '../dto/group-response.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';
import { UpdateGroup } from './interfaces';

@Injectable()
export class UpdateGroupUseCase implements UpdateGroup {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async updateGroup(
    ctx: GroupMembershipContext,
    dto: UpdateGroupDto,
  ): Promise<GroupResponseDto> {
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');

    if (dto.name !== undefined) group.name = dto.name.trim();
    if (dto.timezone !== undefined) group.timezone = dto.timezone;
    if (dto.defaultLocation !== undefined)
      group.defaultLocation = dto.defaultLocation.trim() || null;
    if (dto.defaultDeadlineMinutes !== undefined)
      group.defaultDeadlineMinutes = dto.defaultDeadlineMinutes;
    if (dto.defaultReminderMinutes !== undefined)
      group.defaultReminderMinutes = dto.defaultReminderMinutes;
    await this.groupRepository.save(group);

    const memberCount = await this.memberRepository.count({
      where: { groupId: ctx.groupId },
    });
    return GroupResponseDto.from(group, ctx.role as MemberRole, memberCount);
  }
}
