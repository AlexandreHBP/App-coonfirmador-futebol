/**
 * Sliding renewal: swaps a still-valid session for a fresh token of the same scope
 * (JwtStrategy already re-checked user, tokenVersion and membership/linkVersion).
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { IssueAccessTokenUseCase } from './issue-access-token.usecase';
import { RefreshSession } from './interfaces';

@Injectable()
export class RefreshSessionUseCase implements RefreshSession {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    private readonly issueAccessToken: IssueAccessTokenUseCase,
  ) {}

  async refreshSession(auth: AuthenticatedUser): Promise<AuthResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id: auth.userId },
    });
    if (!user || !user.active) throw new UnauthorizedException();
    if (auth.scope === 'full')
      return this.issueAccessToken.issueFullSession(user);

    const member = await this.memberRepository.findOne({
      where: { id: auth.memberId, userId: user.id },
    });
    if (!member) throw new UnauthorizedException();
    return this.issueAccessToken.issueGroupSession(user, member);
  }
}
