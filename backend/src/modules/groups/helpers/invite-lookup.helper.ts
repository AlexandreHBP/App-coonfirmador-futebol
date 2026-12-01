/** Finds the group behind an invite code, rejecting unknown, disabled and expired invites. */
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { hashToken } from '@/common/utils/secure-token.util';
import { Group } from '../entities/group.entity';

export async function findGroupByInvite(
  repository: Repository<Group>,
  code: string,
): Promise<Group> {
  const group = await repository.findOne({
    where: { inviteCodeHash: hashToken(code) },
  });
  const expired =
    !!group?.inviteExpiresAt && group.inviteExpiresAt.getTime() <= Date.now();
  if (!group || expired) throw new NotFoundException('Convite inválido');
  return group;
}
