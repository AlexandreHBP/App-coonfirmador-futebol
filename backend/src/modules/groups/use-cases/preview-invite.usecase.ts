/** Public preview of an invite (group name + member count). */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitePreviewResponseDto } from '../dto/invite.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { findGroupByInvite } from '../helpers/invite-lookup.helper';
import { PreviewInvite } from './interfaces';

@Injectable()
export class PreviewInviteUseCase implements PreviewInvite {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async previewInvite(code: string): Promise<InvitePreviewResponseDto> {
    const group = await findGroupByInvite(this.groupRepository, code);
    const memberCount = await this.memberRepository.count({
      where: { groupId: group.id },
    });
    return { groupName: group.name, memberCount };
  }
}
