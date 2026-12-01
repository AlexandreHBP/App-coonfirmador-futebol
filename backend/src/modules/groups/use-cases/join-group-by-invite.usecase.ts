/** A logged (full session) user joins a group by invite code. Idempotent. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { GroupResponseDto } from '../dto/group-response.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import { findGroupByInvite } from '../helpers/invite-lookup.helper';
import { JoinGroupByInvite } from './interfaces';

@Injectable()
export class JoinGroupByInviteUseCase implements JoinGroupByInvite {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async joinGroupByInvite(
    userId: number,
    code: string,
  ): Promise<GroupResponseDto> {
    const group = await findGroupByInvite(this.groupRepository, code);

    const { member, memberCount } = await this.dataSource.transaction(
      async (manager) => {
        const existing = await manager.findOne(GroupMember, {
          where: { groupId: group.id, userId },
        });
        if (existing) {
          const total = await manager.count(GroupMember, {
            where: { groupId: group.id },
          });
          return { member: existing, memberCount: total };
        }
        const count = await assertGroupHasRoom(manager, group.id);
        const created = await manager.save(
          manager.create(GroupMember, {
            groupId: group.id,
            userId,
            role: MemberRole.PLAYER,
          }),
        );
        return { member: created, memberCount: count + 1 };
      },
    );
    return GroupResponseDto.from(group, member.role, memberCount);
  }
}
