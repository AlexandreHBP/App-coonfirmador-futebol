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
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentMembership } from '@/common/decorators/current-membership.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import {
  GroupMember,
  GroupRoles,
} from '@/common/decorators/group-roles.decorator';
import { RequireFullSession } from '@/common/decorators/require-full-session.decorator';
import { Paginated, PaginationQueryDto } from '@/common/dto/pagination.dto';
import { type AuthenticatedUser } from '@/common/types/authenticated-user';
import { type GroupMembershipContext } from '@/common/types/group-membership-context';
import { CreateGroupDto, UpdateGroupDto } from './dto/create-group.dto';
import { GroupResponseDto } from './dto/group-response.dto';
import { InviteCodeResponseDto } from './dto/invite.dto';
import { JoinGroupDto } from './dto/join-group.dto';
import { MyGroupItemResponseDto } from './dto/my-group-item.dto';
import { CreateGroupUseCase } from './use-cases/create-group.usecase';
import { DisableInviteCodeUseCase } from './use-cases/disable-invite-code.usecase';
import { GetGroupUseCase } from './use-cases/get-group.usecase';
import { JoinGroupByInviteUseCase } from './use-cases/join-group-by-invite.usecase';
import { ListMyGroupsUseCase } from './use-cases/list-my-groups.usecase';
import { RegenerateInviteCodeUseCase } from './use-cases/regenerate-invite-code.usecase';
import { UpdateGroupUseCase } from './use-cases/update-group.usecase';

@ApiTags('Groups')
@ApiBearerAuth('JWT-auth')
@Controller({ path: 'groups', version: '1' })
export class GroupsController {
  constructor(
    private readonly createGroupUseCase: CreateGroupUseCase,
    private readonly listMyGroupsUseCase: ListMyGroupsUseCase,
    private readonly getGroupUseCase: GetGroupUseCase,
    private readonly updateGroupUseCase: UpdateGroupUseCase,
    private readonly regenerateInviteCodeUseCase: RegenerateInviteCodeUseCase,
    private readonly disableInviteCodeUseCase: DisableInviteCodeUseCase,
    private readonly joinGroupByInviteUseCase: JoinGroupByInviteUseCase,
  ) {}

  @Get()
  @RequireFullSession()
  @ApiOperation({
    summary: 'Meus grupos (papel, próximo jogo, minha resposta)',
  })
  @ApiResponse({
    status: 200,
    type: [MyGroupItemResponseDto],
    description: 'Paginated { items, total, page, limit }',
  })
  @ApiResponse({ status: 403, description: 'Sessão sem telefone verificado' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
  ): Promise<Paginated<MyGroupItemResponseDto>> {
    return this.listMyGroupsUseCase.listMyGroups(
      user.userId,
      query.page,
      query.limit,
    );
  }

  @Post()
  @RequireFullSession()
  @ApiOperation({ summary: 'Cria um grupo; o criador vira administrador' })
  @ApiResponse({ status: 201, type: GroupResponseDto })
  @ApiResponse({ status: 422, description: 'Limite de grupos' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGroupDto,
  ): Promise<GroupResponseDto> {
    return this.createGroupUseCase.createGroup(user.userId, dto);
  }

  @Post('join')
  @UseGuards(ThrottlerGuard)
  @RequireFullSession()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Entra em um grupo pelo código de convite (idempotente)',
  })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @ApiResponse({ status: 404, description: 'Convite inválido' })
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: JoinGroupDto,
  ): Promise<GroupResponseDto> {
    return this.joinGroupByInviteUseCase.joinGroupByInvite(
      user.userId,
      dto.code,
    );
  }

  @Get(':groupId')
  @GroupMember()
  @ApiOperation({ summary: 'Detalhe do grupo e meu papel' })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @ApiResponse({ status: 404, description: 'Grupo não encontrado' })
  get(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<GroupResponseDto> {
    return this.getGroupUseCase.getGroup(ctx);
  }

  @Patch(':groupId')
  @GroupRoles('admin')
  @ApiOperation({
    summary: 'Atualiza nome, fuso, local e prazos padrão (admin)',
  })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @ApiResponse({ status: 403, description: 'Apenas administradores do grupo' })
  update(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: UpdateGroupDto,
  ): Promise<GroupResponseDto> {
    return this.updateGroupUseCase.updateGroup(ctx, dto);
  }

  @Post(':groupId/invite-code')
  @GroupRoles('admin')
  @ApiOperation({ summary: 'Gera outro código de convite (mostrado uma vez)' })
  @ApiResponse({ status: 201, type: InviteCodeResponseDto })
  regenerateInvite(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<InviteCodeResponseDto> {
    return this.regenerateInviteCodeUseCase.regenerateInviteCode(ctx);
  }

  @Delete(':groupId/invite-code')
  @GroupRoles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desliga o convite do grupo' })
  @ApiResponse({ status: 204 })
  disableInvite(
    @Param('groupId', ParseIntPipe) _groupId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<void> {
    return this.disableInviteCodeUseCase.disableInviteCode(ctx);
  }
}
