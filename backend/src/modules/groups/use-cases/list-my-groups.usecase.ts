/** Lists the groups where the user is an active member, with next match and my answer. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Paginated } from '@/common/dto/pagination.dto';
import { Attendance } from '@/modules/matches/entities/attendance.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { MatchStatus } from '@/modules/matches/enums/match-status.enum';
import { MyGroupItemResponseDto } from '../dto/my-group-item.dto';
import { GroupMember } from '../entities/group-member.entity';
import { ListMyGroups } from './interfaces';

@Injectable()
export class ListMyGroupsUseCase implements ListMyGroups {
  constructor(
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
  ) {}

  async listMyGroups(
    userId: number,
    page: number,
    limit: number,
  ): Promise<Paginated<MyGroupItemResponseDto>> {
    const [members, total] = await this.memberRepository.findAndCount({
      where: { userId },
      relations: { group: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    const groupIds = members.map((m) => m.groupId);
    if (!groupIds.length) return { items: [], total, page, limit };

    const [matches, counts] = await Promise.all([
      this.matchRepository.find({
        where: { groupId: In(groupIds), status: MatchStatus.SCHEDULED },
      }),
      this.memberRepository
        .createQueryBuilder('m')
        .select('m.group_id', 'groupId')
        .addSelect('COUNT(*)', 'count')
        .where('m.group_id IN (:...groupIds)', { groupIds })
        .groupBy('m.group_id')
        .getRawMany<{ groupId: number; count: string }>(),
    ]);
    const attendances = matches.length
      ? await this.attendanceRepository.find({
          where: { userId, matchId: In(matches.map((m) => m.id)) },
        })
      : [];

    const items = members.map((member) => {
      const match = matches.find((m) => m.groupId === member.groupId);
      const answer = match && attendances.find((a) => a.matchId === match.id);
      return {
        id: member.groupId,
        name: member.group!.name,
        timezone: member.group!.timezone,
        myRole: member.role,
        memberCount: Number(
          counts.find((c) => Number(c.groupId) === member.groupId)?.count ?? 0,
        ),
        nextMatch: match
          ? {
              id: match.id,
              scheduledAt: match.scheduledAt.toISOString(),
              myStatus: answer?.status ?? null,
            }
          : null,
      };
    });
    return { items, total, page, limit };
  }
}
