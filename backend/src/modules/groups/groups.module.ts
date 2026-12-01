import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '@/auth/auth.module';
import { Attendance } from '@/modules/matches/entities/attendance.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { User } from '@/modules/users/entities/user.entity';
import { GroupMember } from './entities/group-member.entity';
import { Group } from './entities/group.entity';
import { GroupsController } from './groups.controller';
import { InvitesController } from './invites.controller';
import { MembersController } from './members.controller';
import { AddMemberByPhoneUseCase } from './use-cases/add-member-by-phone.usecase';
import { CreateGroupUseCase } from './use-cases/create-group.usecase';
import { DisableInviteCodeUseCase } from './use-cases/disable-invite-code.usecase';
import { GetGroupUseCase } from './use-cases/get-group.usecase';
import { JoinGroupByInviteUseCase } from './use-cases/join-group-by-invite.usecase';
import { LeaveGroupUseCase } from './use-cases/leave-group.usecase';
import { ListMembersUseCase } from './use-cases/list-members.usecase';
import { ListMyGroupsUseCase } from './use-cases/list-my-groups.usecase';
import { PreviewInviteUseCase } from './use-cases/preview-invite.usecase';
import { QuickJoinByInviteUseCase } from './use-cases/quick-join-by-invite.usecase';
import { RegenerateInviteCodeUseCase } from './use-cases/regenerate-invite-code.usecase';
import { RegeneratePersonalLinkUseCase } from './use-cases/regenerate-personal-link.usecase';
import { RemoveMemberUseCase } from './use-cases/remove-member.usecase';
import { UpdateGroupUseCase } from './use-cases/update-group.usecase';
import { UpdateMemberUseCase } from './use-cases/update-member.usecase';

@Module({
  imports: [
    TypeOrmModule.forFeature([Group, GroupMember, User, Match, Attendance]),
    AuthModule,
  ],
  controllers: [GroupsController, InvitesController, MembersController],
  providers: [
    CreateGroupUseCase,
    ListMyGroupsUseCase,
    GetGroupUseCase,
    UpdateGroupUseCase,
    RegenerateInviteCodeUseCase,
    DisableInviteCodeUseCase,
    PreviewInviteUseCase,
    JoinGroupByInviteUseCase,
    QuickJoinByInviteUseCase,
    AddMemberByPhoneUseCase,
    ListMembersUseCase,
    UpdateMemberUseCase,
    RemoveMemberUseCase,
    LeaveGroupUseCase,
    RegeneratePersonalLinkUseCase,
  ],
})
export class GroupsModule {}
