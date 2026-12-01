/** Turns the group invite link off. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '../entities/group.entity';
import { DisableInviteCode } from './interfaces';

@Injectable()
export class DisableInviteCodeUseCase implements DisableInviteCode {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async disableInviteCode(ctx: GroupMembershipContext): Promise<void> {
    await this.groupRepository.update(ctx.groupId, {
      inviteCodeHash: null,
      inviteExpiresAt: null,
    });
  }
}
