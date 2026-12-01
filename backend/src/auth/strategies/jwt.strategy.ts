/**
 * Validates the JWT on every request: user must exist, be active and have the same
 * token_version. For 'group' scope tokens the membership must still be active with the
 * same link_version (so revoking a personal link kills the session immediately).
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import {
  AuthenticatedUser,
  SessionScope,
} from '@/common/types/authenticated-user';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { User } from '@/modules/users/entities/user.entity';

interface JwtPayload {
  sub: number;
  tv: number;
  scope: SessionScope;
  gid?: number;
  mid?: number;
  lv?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
    });
    if (!user || !user.active || user.tokenVersion !== payload.tv) {
      throw new UnauthorizedException();
    }
    if (payload.scope !== 'group') return { userId: user.id, scope: 'full' };

    const member = await this.memberRepository.findOne({
      where: { id: payload.mid },
    });
    if (
      !member ||
      member.userId !== user.id ||
      member.groupId !== payload.gid ||
      member.linkVersion !== payload.lv
    ) {
      throw new UnauthorizedException();
    }
    return {
      userId: user.id,
      scope: 'group',
      groupId: member.groupId,
      memberId: member.id,
    };
  }
}
