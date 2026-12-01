/**
 * Admin registers a player by name + phone. A personal link is issued ONLY when this call
 * creates the account (plain token returned once; only the SHA-256 is stored). When the
 * phone already has an account, the person is added without any credential and the typed
 * name is echoed back (never the real one): they log in by code or through the invite.
 */
import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import dayjs from '@/common/utils/dayjs';
import { generateToken, hashToken } from '@/common/utils/secure-token.util';
import { User } from '@/modules/users/entities/user.entity';
import {
  CreateMemberDto,
  MemberResponseDto,
  PersonalLinkResponseDto,
} from '../dto/member.dto';
import { GroupMember } from '../entities/group-member.entity';
import { MemberRole } from '../enums/member-role.enum';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import {
  PERSONAL_LINK_BYTES,
  PERSONAL_LINK_TTL_DAYS,
} from '../groups.constants';
import { AddMemberByPhone } from './interfaces';

@Injectable()
export class AddMemberByPhoneUseCase implements AddMemberByPhone {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  async addMemberByPhone(
    ctx: GroupMembershipContext,
    dto: CreateMemberDto,
  ): Promise<PersonalLinkResponseDto> {
    const name = dto.name.trim();
    const token = generateToken(PERSONAL_LINK_BYTES);
    const { member, isNewUser } = await this.dataSource.transaction(
      async (manager) => {
        await assertGroupHasRoom(manager, ctx.groupId);
        const existing = await manager.findOne(User, {
          where: { phone: dto.phone },
          withDeleted: true,
        });
        if (existing?.deletedAt)
          throw new ConflictException(
            'Não foi possível cadastrar este telefone',
          );
        const user =
          existing ??
          (await manager.save(
            manager.create(User, { name, phone: dto.phone, active: true }),
          ));
        const already = await manager.findOne(GroupMember, {
          where: { groupId: ctx.groupId, userId: user.id },
        });
        if (already)
          throw new ConflictException('Esta pessoa já é membro do grupo');
        const member = await manager.save(
          manager.create(GroupMember, {
            groupId: ctx.groupId,
            userId: user.id,
            role: MemberRole.PLAYER,
            accessTokenHash: existing ? null : hashToken(token),
            accessTokenExpiresAt: existing
              ? null
              : dayjs().add(PERSONAL_LINK_TTL_DAYS, 'day').toDate(),
          }),
        );
        return { member, isNewUser: !existing };
      },
    );

    const baseUrl = this.config.get<string>(
      'APP_PUBLIC_URL',
      'http://localhost:5173',
    );
    return {
      member: MemberResponseDto.from(member, name, dto.phone, true),
      token: isNewUser ? token : null,
      url: isNewUser ? `${baseUrl}/link/${token}` : null,
    };
  }
}
