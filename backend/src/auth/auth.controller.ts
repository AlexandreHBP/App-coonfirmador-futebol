import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { type AuthenticatedUser } from '@/common/types/authenticated-user';
import { AuthResponseDto, MeResponseDto } from './dto/auth-response.dto';
import { LinkLoginDto } from './dto/link-login.dto';
import { OtpRequestedResponseDto } from './dto/otp-requested-response.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ExchangePersonalLinkUseCase } from './use-cases/exchange-personal-link.usecase';
import { GetCurrentUserUseCase } from './use-cases/get-current-user.usecase';
import { LogoutAllSessionsUseCase } from './use-cases/logout-all-sessions.usecase';
import { RefreshSessionUseCase } from './use-cases/refresh-session.usecase';
import { RequestOtpUseCase } from './use-cases/request-otp.usecase';
import { VerifyOtpUseCase } from './use-cases/verify-otp.usecase';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly requestOtpUseCase: RequestOtpUseCase,
    private readonly verifyOtpUseCase: VerifyOtpUseCase,
    private readonly exchangePersonalLinkUseCase: ExchangePersonalLinkUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logoutAllSessionsUseCase: LogoutAllSessionsUseCase,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('otp/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Envia o código de verificação ao celular' })
  @ApiResponse({ status: 202, type: OtpRequestedResponseDto })
  @ApiResponse({ status: 429, description: 'Muitos pedidos' })
  @ApiResponse({ status: 503, description: 'Canal de envio indisponível' })
  requestOtp(@Body() dto: RequestOtpDto): Promise<OtpRequestedResponseDto> {
    return this.requestOtpUseCase.requestOtp(dto.phone);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Valida o código; cria a conta se o telefone é novo',
  })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Código inválido ou expirado' })
  @ApiResponse({
    status: 422,
    description: 'Nome obrigatório no primeiro acesso',
  })
  verifyOtp(@Body() dto: VerifyOtpDto): Promise<AuthResponseDto> {
    return this.verifyOtpUseCase.verifyOtp(dto.phone, dto.code, dto.name);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Troca o link pessoal por uma sessão do grupo' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Link inválido' })
  exchangeLink(@Body() dto: LinkLoginDto): Promise<AuthResponseDto> {
    return this.exchangePersonalLinkUseCase.exchangePersonalLink(dto.token);
  }

  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Usuário logado e escopo da sessão' })
  @ApiResponse({ status: 200, type: MeResponseDto })
  me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponseDto> {
    return this.getCurrentUserUseCase.getCurrentUser(user);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Renova a sessão atual (novo token, mesmo escopo)' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Sessão inválida ou expirada' })
  refresh(@CurrentUser() user: AuthenticatedUser): Promise<AuthResponseDto> {
    return this.refreshSessionUseCase.refreshSession(user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Encerra todas as sessões do usuário (revoga os tokens)',
  })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 401, description: 'Sessão inválida ou expirada' })
  logout(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.logoutAllSessionsUseCase.logoutAllSessions(user.userId);
  }
}
