/** Match history of the group (newest first), optionally filtered by status. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Paginated } from '@/common/dto/pagination.dto';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { ListMatchesQueryDto } from '../dto/list-matches-query.dto';
import { MatchResponseDto } from '../dto/match-response.dto';
import { Match } from '../entities/match.entity';
import { ListMatches } from './interfaces';

@Injectable()
export class ListMatchesUseCase implements ListMatches {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async listMatches(
    ctx: GroupMembershipContext,
    query: ListMatchesQueryDto,
  ): Promise<Paginated<MatchResponseDto>> {
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');
    const [rows, total] = await this.matchRepository.findAndCount({
      where: {
        groupId: ctx.groupId,
        ...(query.status ? { status: query.status } : {}),
      },
      order: { scheduledAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return {
      items: rows.map((m) =>
        MatchResponseDto.from(m, group.timezone, ctx.role),
      ),
      total,
      page: query.page,
      limit: query.limit,
    };
  }
}
