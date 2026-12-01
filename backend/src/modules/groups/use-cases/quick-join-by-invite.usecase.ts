/**
 * Quick join through the group invite (name + phone) -> 'group' scoped session.
 * The response is indistinguishable whether or not the phone already had an account: for
 * an existing account NOTHING is changed and a decoy token (rejected on first use) is
 * returned, so the public endpoint cannot be used to enumerate registered phones nor to
 * impersonate anyone. Can be disabled with INVITE_QUICK_JOIN=false.
 */
import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { AuthResponseDto } from '@/auth/dto/auth-response.dto';
import { IssueAccessTokenUseCase } from '@/auth/use-cases/issue-access-token.usecase';
import { User } from '@/modules/users/entities/user.entity';
import { QuickJoinDto } from '../dto/join-group.dto';
import { GroupMember } from '../entities/group-member.entity';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';
import { assertGroupHasRoom } from '../helpers/group-capacity.helper';
import { findGroupByInvite } from '../helpers/invite-lookup.helper';
import { QuickJoinByInvite } from './interfaces';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class QuickJoinByInviteUseCase implements QuickJoinByInvite {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly issueAccessToken: IssueAccessTokenUseCase,
    private readonly config: ConfigService,
  ) {}

  async quickJoinByInvite(
    code: string,
    dto: QuickJoinDto,
  ): Promise<AuthResponseDto> {
    if (this.config.get<string>('INVITE_QUICK_JOIN', 'true') !== 'true') {
      throw new ForbiddenException(
        'Entrada rápida desativada. Entre com o código no celular.',
      );
    }
    const group = await findGroupByInvite(this.groupRepository, code);
    const name = dto.name.trim();
    const decoy = () =>
      this.issueAccessToken.issueDecoyGroupSession(name, dto.phone, group.id);

    const existing = await this.userRepository.findOne({
      where: { phone: dto.phone },
      withDeleted: true,
    });
    if (existing) return decoy();

    try {
      const { user, member } = await this.dataSource.transaction(
        async (manager) => {
          await assertGroupHasRoom(manager, group.id);
          const savedUser = await manager.save(
            manager.create(User, { name, phone: dto.phone, active: true }),
          );
          const savedMember = await manager.save(
            manager.create(GroupMember, {
              groupId: group.id,
              userId: savedUser.id,
              role: MemberRole.PLAYER,
            }),
          );
          return { user: savedUser, member: savedMember };
        },
      );
      return await this.issueAccessToken.issueGroupSession(user, member);
    } catch (error) {
      const code23505 =
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION;
      if (code23505) return decoy();
      throw error;
    }
  }
}
