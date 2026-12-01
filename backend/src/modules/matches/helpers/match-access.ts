/**
 * Shared match access rules.
 *  - loadGroupMatch: child resources are always looked up by (id AND group_id) -> 404 (IDOR safe)
 *  - assertCanChange: player window = scheduled && now < deadline;
 *    admin window = scheduled && now < scheduled_at (admin adjusts everything until kickoff)
 */
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import dayjs from '@/common/utils/dayjs';
import { MemberRoleValue } from '@/common/types/group-membership-context';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';

export async function loadGroupMatch(
  repository: Repository<Match>,
  groupId: number,
  matchId: number,
): Promise<Match> {
  const match = await repository.findOne({ where: { id: matchId, groupId } });
  if (!match) throw new NotFoundException('Jogo não encontrado');
  return match;
}

export function canPlayerChange(match: Match, now = dayjs.utc()): boolean {
  return (
    match.status === MatchStatus.SCHEDULED &&
    now.isBefore(dayjs.utc(match.responseDeadlineAt))
  );
}

export function canAdminChange(match: Match, now = dayjs.utc()): boolean {
  return (
    match.status === MatchStatus.SCHEDULED &&
    now.isBefore(dayjs.utc(match.scheduledAt))
  );
}

export function canChangeAs(
  match: Match,
  role: MemberRoleValue,
  now = dayjs.utc(),
): boolean {
  return role === 'admin'
    ? canAdminChange(match, now)
    : canPlayerChange(match, now);
}

export function assertCanChange(
  match: Match,
  role: MemberRoleValue,
  now = dayjs.utc(),
): void {
  if (canChangeAs(match, role, now)) return;
  if (match.status !== MatchStatus.SCHEDULED) {
    throw new ConflictException(
      'Este jogo não está mais aberto para alterações',
    );
  }
  throw new ConflictException(
    role === 'admin'
      ? 'O jogo já começou'
      : 'Prazo para alterar a resposta encerrado. Fale com o administrador',
  );
}
