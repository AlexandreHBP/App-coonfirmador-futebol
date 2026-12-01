/** Generates a new group invite code (only the SHA-256 is stored; plain text returned once). */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { generateToken, hashToken } from '@/common/utils/secure-token.util';
import { InviteCodeResponseDto } from '../dto/invite.dto';
import { Group } from '../entities/group.entity';
import dayjs from '@/common/utils/dayjs';
import { INVITE_CODE_BYTES, INVITE_TTL_DAYS } from '../groups.constants';
import { RegenerateInviteCode } from './interfaces';

@Injectable()
export class RegenerateInviteCodeUseCase implements RegenerateInviteCode {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    private readonly config: ConfigService,
  ) {}

  async regenerateInviteCode(
    ctx: GroupMembershipContext,
  ): Promise<InviteCodeResponseDto> {
    const code = generateToken(INVITE_CODE_BYTES);
    await this.groupRepository.update(ctx.groupId, {
      inviteCodeHash: hashToken(code),
      inviteExpiresAt: dayjs().add(INVITE_TTL_DAYS, 'day').toDate(),
    });
    const baseUrl = this.config.get<string>(
      'APP_PUBLIC_URL',
      'http://localhost:5173',
    );
    return { code, url: `${baseUrl}/convite/${code}` };
  }
}
