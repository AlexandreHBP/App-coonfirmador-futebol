import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthResponseDto } from '@/auth/dto/auth-response.dto';
import { Public } from '@/common/decorators/public.decorator';
import { InvitePreviewResponseDto } from './dto/invite.dto';
import { QuickJoinDto } from './dto/join-group.dto';
import { PreviewInviteUseCase } from './use-cases/preview-invite.usecase';
import { QuickJoinByInviteUseCase } from './use-cases/quick-join-by-invite.usecase';

@ApiTags('Invites')
@Public()
@UseGuards(ThrottlerGuard)
@Controller({ path: 'invites', version: '1' })
export class InvitesController {
  constructor(
    private readonly previewInviteUseCase: PreviewInviteUseCase,
    private readonly quickJoinByInviteUseCase: QuickJoinByInviteUseCase,
  ) {}

  @Get(':code')
  @ApiOperation({ summary: 'Prévia pública do convite' })
  @ApiResponse({ status: 200, type: InvitePreviewResponseDto })
  @ApiResponse({ status: 404, description: 'Convite inválido' })
  preview(@Param('code') code: string): Promise<InvitePreviewResponseDto> {
    return this.previewInviteUseCase.previewInvite(code);
  }

  @Post(':code/quick-join')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Entrada rápida com nome + telefone novo (sessão do grupo)',
  })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'Telefone já cadastrado' })
  quickJoin(
    @Param('code') code: string,
    @Body() dto: QuickJoinDto,
  ): Promise<AuthResponseDto> {
    return this.quickJoinByInviteUseCase.quickJoinByInvite(code, dto);
  }
}
