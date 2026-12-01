/**
 * Serializes member inserts per group (row lock on the group) and enforces the member cap
 * inside the caller's transaction, so concurrent joins cannot exceed the limit.
 */
import { UnprocessableEntityException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MAX_MEMBERS_PER_GROUP } from '../groups.constants';

export async function lockGroup(
  manager: EntityManager,
  groupId: number,
): Promise<void> {
  await manager
    .createQueryBuilder(Group, 'g')
    .select('g.id')
    .where('g.id = :groupId', { groupId })
    .setLock('pessimistic_write')
    .getOne();
}

export async function assertGroupHasRoom(
  manager: EntityManager,
  groupId: number,
): Promise<number> {
  await lockGroup(manager, groupId);
  const count = await manager.count(GroupMember, { where: { groupId } });
  if (count >= MAX_MEMBERS_PER_GROUP)
    throw new UnprocessableEntityException('Grupo lotado');
  return count;
}
