/**
 * Exchanges the admin-issued personal link token for a 'group' scoped session.
 * Refused when the link expired or the account already has a verified phone (the owner
 * proved the number, so only OTP logins are valid for it).
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashToken } from '@/common/utils/secure-token.util';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Group } from '@/modules/groups/entities/group.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { IssueAccessTokenUseCase } from './issue-access-token.usecase';
import { ExchangePersonalLink } from './interfaces';

const INVALID_LINK = 'Link inválido ou expirado';

@Injectable()
export class ExchangePersonalLinkUseCase implements ExchangePersonalLink {
  constructor(
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly issueAccessToken: IssueAccessTokenUseCase,
  ) {}

  async exchangePersonalLink(token: string): Promise<AuthResponseDto> {
    const member = await this.memberRepository.findOne({
      where: { accessTokenHash: hashToken(token) },
    });
    if (!member) throw new UnauthorizedException(INVALID_LINK);

    const [user, group] = await Promise.all([
      this.userRepository.findOne({ where: { id: member.userId } }),
      this.groupRepository.findOne({ where: { id: member.groupId } }),
    ]);
    const expired =
      !member.accessTokenExpiresAt ||
      member.accessTokenExpiresAt.getTime() <= Date.now();
    if (!user || !user.active || !group || expired || user.phoneVerifiedAt)
      throw new UnauthorizedException(INVALID_LINK);

    return this.issueAccessToken.issueGroupSession(user, member);
  }
}
