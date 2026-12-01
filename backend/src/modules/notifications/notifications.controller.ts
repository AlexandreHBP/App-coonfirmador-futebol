import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { type AuthenticatedUser } from '@/common/types/authenticated-user';
import {
  ListNotificationsQueryDto,
  NotificationListResponseDto,
} from './dto/notification.dto';
import { ListMyNotificationsUseCase } from './use-cases/list-my-notifications.usecase';
import { MarkNotificationsReadUseCase } from './use-cases/mark-notifications-read.usecase';

@ApiTags('Notifications')
@ApiBearerAuth('JWT-auth')
@Controller({ path: 'notifications', version: '1' })
export class NotificationsController {
  constructor(
    private readonly listMyNotificationsUseCase: ListMyNotificationsUseCase,
    private readonly markNotificationsReadUseCase: MarkNotificationsReadUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Minha caixa de avisos' })
  @ApiResponse({ status: 200, type: NotificationListResponseDto })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListNotificationsQueryDto,
  ): Promise<NotificationListResponseDto> {
    return this.listMyNotificationsUseCase.listMyNotifications(user, query);
  }

  // Declared before ':id/read' so "read-all" is not parsed as an id
  @Post('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Marca todos como lidos' })
  @ApiResponse({ status: 204 })
  readAll(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.markNotificationsReadUseCase.markAllNotificationsRead(user);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Marca um aviso como lido' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'Aviso não encontrado' })
  read(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.markNotificationsReadUseCase.markNotificationRead(user, id);
  }
}
