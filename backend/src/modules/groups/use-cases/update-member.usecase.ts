/** Admin promotes/demotes a member. The last admin can never be demoted (422). */
import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MemberResponseDto, UpdateMemberDto } from '../dto/member.dto';
import { GroupMember } from '../entities/group-member.entity';
import { MemberRole } from '../enums/member-role.enum';
import { lockGroup } from '../helpers/group-capacity.helper';
import { UpdateMember } from './interfaces';

@Injectable()
export class UpdateMemberUseCase implements UpdateMember {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async updateMember(
    ctx: GroupMembershipContext,
    memberId: number,
    dto: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    const member = await this.memberRepository.findOne({
      where: { id: memberId, groupId: ctx.groupId },
      relations: { user: true },
    });
    if (!member) throw new NotFoundException('Membro não encontrado');

    if (dto.role && dto.role !== member.role) {
      const role = dto.role;
      await this.dataSource.transaction(async (manager) => {
        await lockGroup(manager, ctx.groupId);
        if (member.role === MemberRole.ADMIN)
          await this.assertNotLastAdmin(manager, ctx.groupId);
        await manager.update(GroupMember, member.id, { role });
      });
      member.role = role;
    }
    return MemberResponseDto.from(
      member,
      member.user!.name,
      member.user!.phone,
      true,
    );
  }

  private async assertNotLastAdmin(
    manager: EntityManager,
    groupId: number,
  ): Promise<void> {
    const admins = await manager.count(GroupMember, {
      where: { groupId, role: MemberRole.ADMIN },
    });
    if (admins <= 1) {
      throw new UnprocessableEntityException(
        'O grupo precisa ter pelo menos um administrador',
      );
    }
  }
}
