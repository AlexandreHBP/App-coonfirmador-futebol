/**
 * Issues a new personal link, revoking the previous one (link_version++ kills sessions).
 * Refused (409) for accounts that already proved phone ownership or that exist outside
 * this group: a group admin must never obtain a credential for somebody else's account.
 */
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import dayjs from '@/common/utils/dayjs';
import { generateToken, hashToken } from '@/common/utils/secure-token.util';
import { User } from '@/modules/users/entities/user.entity';
import { MemberResponseDto, PersonalLinkResponseDto } from '../dto/member.dto';
import { GroupMember } from '../entities/group-member.entity';
import {
  PERSONAL_LINK_BYTES,
  PERSONAL_LINK_TTL_DAYS,
} from '../groups.constants';
import { RegeneratePersonalLink } from './interfaces';

const NOT_ALLOWED =
  'Esta pessoa já tem conta própria: ela deve entrar com o código no celular';

@Injectable()
export class RegeneratePersonalLinkUseCase implements RegeneratePersonalLink {
  constructor(
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async regeneratePersonalLink(
    ctx: GroupMembershipContext,
    memberId: number,
  ): Promise<PersonalLinkResponseDto> {
    const member = await this.memberRepository.findOne({
      where: { id: memberId, groupId: ctx.groupId },
    });
    if (!member) throw new NotFoundException('Membro não encontrado');
    const user = await this.userRepository.findOneOrFail({
      where: { id: member.userId },
    });
    if (user.phoneVerifiedAt) throw new ConflictException(NOT_ALLOWED);
    const elsewhere = await this.memberRepository.count({
      where: { userId: user.id, groupId: Not(ctx.groupId) },
    });
    if (elsewhere > 0) throw new ConflictException(NOT_ALLOWED);

    const token = generateToken(PERSONAL_LINK_BYTES);
    member.accessTokenHash = hashToken(token);
    member.accessTokenExpiresAt = dayjs()
      .add(PERSONAL_LINK_TTL_DAYS, 'day')
      .toDate();
    member.linkVersion += 1;
    await this.memberRepository.save(member);

    const baseUrl = this.config.get<string>(
      'APP_PUBLIC_URL',
      'http://localhost:5173',
    );
    return {
      member: MemberResponseDto.from(member, user.name, user.phone, true),
      token,
      url: `${baseUrl}/link/${token}`,
    };
  }
}
