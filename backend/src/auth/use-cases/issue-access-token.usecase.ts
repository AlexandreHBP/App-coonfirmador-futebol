/** Issues JWTs: 'full' (verified phone) or 'group' (quick access limited to one group). */
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { UserResponseDto } from '@/modules/users/dto/user-response.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import {
  IssueDecoyGroupSession,
  IssueFullSession,
  IssueGroupSession,
} from './interfaces';

@Injectable()
export class IssueAccessTokenUseCase
  implements IssueFullSession, IssueGroupSession, IssueDecoyGroupSession
{
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async issueFullSession(user: User): Promise<AuthResponseDto> {
    await this.touchLastLogin(user);
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      tv: user.tokenVersion,
      scope: 'full',
    });
    return {
      accessToken,
      user: UserResponseDto.from(user),
      scope: 'full',
      groupId: null,
    };
  }

  async issueGroupSession(
    user: User,
    member: GroupMember,
  ): Promise<AuthResponseDto> {
    await this.touchLastLogin(user);
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      tv: user.tokenVersion,
      scope: 'group',
      gid: member.groupId,
      mid: member.id,
      lv: member.linkVersion,
    });
    return {
      accessToken,
      user: UserResponseDto.from(user),
      scope: 'group',
      groupId: member.groupId,
    };
  }

  /**
   * Well-formed 'group' token that belongs to no account (sub 0): the JwtStrategy rejects it
   * on first use. Lets the public quick-join answer identically whether or not the phone
   * already had an account.
   */
  async issueDecoyGroupSession(
    name: string,
    phone: string,
    groupId: number,
  ): Promise<AuthResponseDto> {
    const accessToken = await this.jwtService.signAsync({
      sub: 0,
      tv: 0,
      scope: 'group',
      gid: groupId,
      mid: 0,
      lv: 0,
    });
    return {
      accessToken,
      user: { id: 0, name, phone, phoneVerified: false },
      scope: 'group',
      groupId,
    };
  }

  private async touchLastLogin(user: User): Promise<void> {
    await this.userRepository.update(user.id, { lastLoginAt: new Date() });
  }
}
