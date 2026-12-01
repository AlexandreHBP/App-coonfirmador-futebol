/** Removes a member (soft delete), revoking the personal link. Last admin is protected (422). */
import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { GroupMember } from '../entities/group-member.entity';
import { MemberRole } from '../enums/member-role.enum';
import { lockGroup } from '../helpers/group-capacity.helper';
import { RemoveMember } from './interfaces';

@Injectable()
export class RemoveMemberUseCase implements RemoveMember {
  constructor(private readonly dataSource: DataSource) {}

  async removeMember(
    ctx: GroupMembershipContext,
    memberId: number,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await lockGroup(manager, ctx.groupId);
      const member = await manager.findOne(GroupMember, {
        where: { id: memberId, groupId: ctx.groupId },
      });
      if (!member) throw new NotFoundException('Membro não encontrado');

      if (member.role === MemberRole.ADMIN) {
        const admins = await manager.count(GroupMember, {
          where: { groupId: ctx.groupId, role: MemberRole.ADMIN },
        });
        if (admins <= 1) {
          throw new UnprocessableEntityException(
            'O grupo precisa ter pelo menos um administrador',
          );
        }
      }
      await manager.update(GroupMember, member.id, {
        accessTokenHash: null,
        accessTokenExpiresAt: null,
        linkVersion: member.linkVersion + 1,
      });
      await manager.softDelete(GroupMember, member.id);
    });
  }
}
