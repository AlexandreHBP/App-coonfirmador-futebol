/** Lists active members. Phones are visible only to admins. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MemberResponseDto } from '../dto/member.dto';
import { GroupMember } from '../entities/group-member.entity';
import { ListMembers } from './interfaces';

@Injectable()
export class ListMembersUseCase implements ListMembers {
  constructor(
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async listMembers(ctx: GroupMembershipContext): Promise<MemberResponseDto[]> {
    const members = await this.memberRepository.find({
      where: { groupId: ctx.groupId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
    const isAdmin = ctx.role === 'admin';
    return members.map((m) =>
      MemberResponseDto.from(m, m.user!.name, m.user!.phone, isAdmin),
    );
  }
}
