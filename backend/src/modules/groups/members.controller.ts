import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentMembership } from '@/common/decorators/current-membership.decorator';
import {
  GroupMember,
  GroupRoles,
} from '@/common/decorators/group-roles.decorator';
import { type GroupMembershipContext } from '@/common/types/group-membership-context';
import {
  CreateMemberDto,
  MemberResponseDto,
  PersonalLinkResponseDto,
  UpdateMemberDto,
} from './dto/member.dto';
import { AddMemberByPhoneUseCase } from './use-cases/add-member-by-phone.usecase';
import { LeaveGroupUseCase } from './use-cases/leave-group.usecase';
import { ListMembersUseCase } from './use-cases/list-members.usecase';
import { RegeneratePersonalLinkUseCase } from './use-cases/regenerate-personal-link.usecase';
import { RemoveMemberUseCase } from './use-cases/remove-member.usecase';
import { UpdateMemberUseCase } from './use-cases/update-member.usecase';

@ApiTags('Members')
@ApiBearerAuth('JWT-auth')
@Controller({ path: 'groups/:groupId/members', version: '1' })
export class MembersController {
  constructor(
    private readonly addMemberByPhoneUseCase: AddMemberByPhoneUseCase,
    private readonly listMembersUseCase: ListMembersUseCase,
    private readonly updateMemberUseCase: UpdateMemberUseCase,
    private readonly removeMemberUseCase: RemoveMemberUseCase,
    private readonly leaveGroupUseCase: LeaveGroupUseCase,
    private readonly regeneratePersonalLinkUseCase: RegeneratePersonalLinkUseCase,
  ) {}

  @Get()
  @GroupMember()
  @ApiOperation({ summary: 'Lista membros (telefone só para admin)' })
  @ApiResponse({ status: 200, type: [MemberResponseDto] })
  list(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MemberResponseDto[]> {
    return this.listMembersUseCase.listMembers(ctx);
  }

  @Post()
  @GroupRoles('admin')
  @ApiOperation({
    summary: 'Cadastra jogador por nome + telefone e gera o link pessoal',
  })
  @ApiResponse({ status: 201, type: PersonalLinkResponseDto })
  @ApiResponse({ status: 409, description: 'Já é membro' })
  create(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: CreateMemberDto,
  ): Promise<PersonalLinkResponseDto> {
    return this.addMemberByPhoneUseCase.addMemberByPhone(ctx, dto);
  }

  // Declared before ':memberId' so "me" is not parsed as an id
  @Delete('me')
  @GroupMember()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sair do grupo' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 422, description: 'Último administrador' })
  leave(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<void> {
    return this.leaveGroupUseCase.leaveGroup(ctx);
  }

  @Patch(':memberId')
  @GroupRoles('admin')
  @ApiOperation({ summary: 'Promove/rebaixa um membro' })
  @ApiResponse({ status: 200, type: MemberResponseDto })
  update(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @Param('memberId', ParseIntPipe) memberId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    return this.updateMemberUseCase.updateMember(ctx, memberId, dto);
  }

  @Delete(':memberId')
  @GroupRoles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um membro (revoga o link pessoal)' })
  @ApiResponse({ status: 204 })
  remove(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @Param('memberId', ParseIntPipe) memberId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<void> {
    return this.removeMemberUseCase.removeMember(ctx, memberId);
  }

  @Post(':memberId/personal-link')
  @GroupRoles('admin')
  @ApiOperation({ summary: 'Gera outro link pessoal (revoga o anterior)' })
  @ApiResponse({ status: 201, type: PersonalLinkResponseDto })
  regenerateLink(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @Param('memberId', ParseIntPipe) memberId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<PersonalLinkResponseDto> {
    return this.regeneratePersonalLinkUseCase.regeneratePersonalLink(
      ctx,
      memberId,
    );
  }
}
