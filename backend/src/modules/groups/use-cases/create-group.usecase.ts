/** Creates a group and makes the creator its admin (single transaction). Full session only. */
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateGroupDto } from '../dto/create-group.dto';
import { GroupResponseDto } from '../dto/group-response.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';
import { MAX_GROUPS_CREATED_PER_USER } from '../groups.constants';
import { CreateGroup } from './interfaces';

@Injectable()
export class CreateGroupUseCase implements CreateGroup {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    private readonly config: ConfigService,
  ) {}

  async createGroup(
    userId: number,
    dto: CreateGroupDto,
  ): Promise<GroupResponseDto> {
    const created = await this.groupRepository.count({
      where: { createdByUserId: userId },
    });
    if (created >= MAX_GROUPS_CREATED_PER_USER) {
      throw new UnprocessableEntityException(
        'Limite de grupos criados atingido',
      );
    }

    const group = await this.dataSource.transaction(async (manager) => {
      const saved = await manager.save(
        manager.create(Group, {
          name: dto.name.trim(),
          timezone: dto.timezone ?? 'America/Sao_Paulo',
          defaultLocation: dto.defaultLocation?.trim() || null,
          defaultDeadlineMinutes:
            dto.defaultDeadlineMinutes ??
            Number(this.config.get('DEFAULT_DEADLINE_MINUTES', '120')),
          defaultReminderMinutes:
            dto.defaultReminderMinutes ??
            Number(
              this.config.get(
                'DEFAULT_REMINDER_MINUTES_BEFORE_DEADLINE',
                '180',
              ),
            ),
          createdByUserId: userId,
        }),
      );
      await manager.save(
        manager.create(GroupMember, {
          groupId: saved.id,
          userId,
          role: MemberRole.ADMIN,
        }),
      );
      return saved;
    });
    return GroupResponseDto.from(group, MemberRole.ADMIN, 1);
  }
}
