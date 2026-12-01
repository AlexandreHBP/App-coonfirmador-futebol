import {
  BadRequestException,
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
  Put,
  Query,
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
import { Paginated } from '@/common/dto/pagination.dto';
import { type GroupMembershipContext } from '@/common/types/group-membership-context';
import {
  AdminSetAttendanceDto,
  UpsertAttendanceDto,
} from './dto/attendance.dto';
import { CreateMatchDto, UpdateMatchDto } from './dto/create-match.dto';
import { ListMatchesQueryDto } from './dto/list-matches-query.dto';
import { MatchResponseDto } from './dto/match-response.dto';
import {
  AttendanceAdminItemResponseDto,
  MatchSummaryResponseDto,
} from './dto/match-summary-response.dto';
import { AdminSetAttendanceUseCase } from './use-cases/admin-set-attendance.usecase';
import { CancelMatchUseCase } from './use-cases/cancel-match.usecase';
import { ClaimGoalkeeperSlotUseCase } from './use-cases/claim-goalkeeper-slot.usecase';
import { CreateMatchUseCase } from './use-cases/create-match.usecase';
import { FinishMatchUseCase } from './use-cases/finish-match.usecase';
import { GetCurrentMatchUseCase } from './use-cases/get-current-match.usecase';
import { GetMatchSummaryUseCase } from './use-cases/get-match-summary.usecase';
import { ListMatchAttendancesUseCase } from './use-cases/list-match-attendances.usecase';
import { ListMatchesUseCase } from './use-cases/list-matches.usecase';
import { ReleaseGoalkeeperSlotUseCase } from './use-cases/release-goalkeeper-slot.usecase';
import { UpdateMatchUseCase } from './use-cases/update-match.usecase';
import { UpsertMyAttendanceUseCase } from './use-cases/upsert-my-attendance.usecase';

const parseSlot = (value: string): 1 | 2 => {
  if (value !== '1' && value !== '2')
    throw new BadRequestException('Vaga de goleiro deve ser 1 ou 2');
  return Number(value) as 1 | 2;
};

@ApiTags('Matches')
@ApiBearerAuth('JWT-auth')
@Controller({ path: 'groups/:groupId/matches', version: '1' })
export class MatchesController {
  constructor(
    private readonly createMatchUseCase: CreateMatchUseCase,
    private readonly updateMatchUseCase: UpdateMatchUseCase,
    private readonly finishMatchUseCase: FinishMatchUseCase,
    private readonly cancelMatchUseCase: CancelMatchUseCase,
    private readonly getCurrentMatchUseCase: GetCurrentMatchUseCase,
    private readonly getMatchSummaryUseCase: GetMatchSummaryUseCase,
    private readonly listMatchesUseCase: ListMatchesUseCase,
    private readonly upsertMyAttendanceUseCase: UpsertMyAttendanceUseCase,
    private readonly adminSetAttendanceUseCase: AdminSetAttendanceUseCase,
    private readonly claimGoalkeeperSlotUseCase: ClaimGoalkeeperSlotUseCase,
    private readonly releaseGoalkeeperSlotUseCase: ReleaseGoalkeeperSlotUseCase,
    private readonly listMatchAttendancesUseCase: ListMatchAttendancesUseCase,
  ) {}

  // 'current' must be declared before ':matchId'
  @Get('current')
  @GroupMember()
  @ApiOperation({ summary: 'Jogo ativo + resumo + votos + minha resposta' })
  @ApiResponse({
    status: 200,
    type: MatchSummaryResponseDto,
    description: 'match=null quando não há jogo ativo',
  })
  current(
    @Param('groupId', ParseIntPipe) _g: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto> {
    return this.getCurrentMatchUseCase.getCurrentMatch(ctx);
  }

  @Get()
  @GroupMember()
  @ApiOperation({ summary: 'Histórico de jogos' })
  @ApiResponse({
    status: 200,
    type: [MatchResponseDto],
    description: 'Paginated { items, total, page, limit }',
  })
  list(
    @Param('groupId', ParseIntPipe) _g: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Query() query: ListMatchesQueryDto,
  ): Promise<Paginated<MatchResponseDto>> {
    return this.listMatchesUseCase.listMatches(ctx, query);
  }

  @Post()
  @GroupRoles('admin')
  @ApiOperation({ summary: 'Cria o jogo (admin)' })
  @ApiResponse({ status: 201, type: MatchResponseDto })
  @ApiResponse({ status: 400, description: 'Horários inválidos' })
  @ApiResponse({ status: 409, description: 'Já existe jogo ativo' })
  create(
    @Param('groupId', ParseIntPipe) _g: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: CreateMatchDto,
  ): Promise<MatchResponseDto> {
    return this.createMatchUseCase.createMatch(ctx, dto);
  }

  @Get(':matchId')
  @GroupMember()
  @ApiOperation({ summary: 'Detalhe do jogo + resumo' })
  @ApiResponse({ status: 200, type: MatchSummaryResponseDto })
  detail(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto> {
    return this.getMatchSummaryUseCase.getMatchSummary(ctx, matchId);
  }

  @Patch(':matchId')
  @GroupRoles('admin')
  @ApiOperation({
    summary:
      'Ajusta horário/local/prazo/lembrete (admin); avisa se o horário mudou',
  })
  @ApiResponse({ status: 200, type: MatchResponseDto })
  @ApiResponse({ status: 403, description: 'Apenas administradores do grupo' })
  @ApiResponse({ status: 409, description: 'Jogo não editável' })
  update(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: UpdateMatchDto,
  ): Promise<MatchResponseDto> {
    return this.updateMatchUseCase.updateMatch(ctx, matchId, dto);
  }

  @Post(':matchId/finish')
  @GroupRoles('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Encerra o jogo (vai para o histórico)' })
  @ApiResponse({ status: 200, type: MatchResponseDto })
  finish(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchResponseDto> {
    return this.finishMatchUseCase.finishMatch(ctx, matchId);
  }

  @Post(':matchId/cancel')
  @GroupRoles('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancela o jogo e avisa os membros' })
  @ApiResponse({ status: 200, type: MatchResponseDto })
  cancel(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchResponseDto> {
    return this.cancelMatchUseCase.cancelMatch(ctx, matchId);
  }

  @Get(':matchId/attendances')
  @GroupRoles('admin')
  @ApiOperation({ summary: 'Lista completa com pendentes e telefones (admin)' })
  @ApiResponse({ status: 200, type: [AttendanceAdminItemResponseDto] })
  attendances(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<AttendanceAdminItemResponseDto[]> {
    return this.listMatchAttendancesUseCase.listMatchAttendances(ctx, matchId);
  }

  @Put(':matchId/attendance/me')
  @GroupMember()
  @ApiOperation({ summary: 'Vou jogar / Não vou + avulsos' })
  @ApiResponse({ status: 200, type: MatchSummaryResponseDto })
  @ApiResponse({ status: 409, description: 'Prazo encerrado' })
  upsertMine(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: UpsertAttendanceDto,
  ): Promise<MatchSummaryResponseDto> {
    return this.upsertMyAttendanceUseCase.upsertMyAttendance(ctx, matchId, dto);
  }

  @Put(':matchId/attendances/:userId')
  @GroupRoles('admin')
  @ApiOperation({
    summary: 'Altera a resposta de um membro (admin, até o horário do jogo)',
  })
  @ApiResponse({ status: 200, type: MatchSummaryResponseDto })
  @ApiResponse({ status: 404, description: 'Não é membro' })
  adminSet(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentMembership() ctx: GroupMembershipContext,
    @Body() dto: AdminSetAttendanceDto,
  ): Promise<MatchSummaryResponseDto> {
    return this.adminSetAttendanceUseCase.adminSetAttendance(
      ctx,
      matchId,
      userId,
      dto,
    );
  }

  @Put(':matchId/goalkeepers/:slot')
  @GroupMember()
  @ApiOperation({ summary: 'Assume a vaga de Goleiro 1 ou 2' })
  @ApiResponse({ status: 200, type: MatchSummaryResponseDto })
  @ApiResponse({ status: 409, description: 'Vaga ocupada ou prazo encerrado' })
  claim(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @Param('slot') slot: string,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto> {
    return this.claimGoalkeeperSlotUseCase.claimGoalkeeperSlot(
      ctx,
      matchId,
      parseSlot(slot),
    );
  }

  @Delete(':matchId/goalkeepers/:slot')
  @GroupMember()
  @ApiOperation({
    summary: 'Libera a vaga de goleiro (a própria, ou qualquer uma se admin)',
  })
  @ApiResponse({ status: 200, type: MatchSummaryResponseDto })
  release(
    @Param('groupId', ParseIntPipe) _g: number,
    @Param('matchId', ParseIntPipe) matchId: number,
    @Param('slot') slot: string,
    @CurrentMembership() ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto> {
    return this.releaseGoalkeeperSlotUseCase.releaseGoalkeeperSlot(
      ctx,
      matchId,
      parseSlot(slot),
    );
  }
}
