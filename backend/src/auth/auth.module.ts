/**
 * Authentication module: JWT sessions (scopes full/group), OTP by phone, personal link,
 * and the global guards (JWT -> full session -> group role).
 */
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { PhoneVerification } from '@/modules/users/entities/phone-verification.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AuthController } from './auth.controller';
import { DisabledOtpSender } from './channels/disabled-otp-sender';
import { ConsoleOtpSender } from './channels/console-otp-sender';
import { OTP_SENDER } from './channels/otp-sender.interface';
import { selectOtpSender } from './channels/select-otp-sender';
import { FullSessionGuard } from './guards/full-session.guard';
import { GroupRoleGuard } from './guards/group-role.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtStrategy } from './strategies/jwt.strategy';
import { ExchangePersonalLinkUseCase } from './use-cases/exchange-personal-link.usecase';
import { GetCurrentUserUseCase } from './use-cases/get-current-user.usecase';
import { IssueAccessTokenUseCase } from './use-cases/issue-access-token.usecase';
import { LogoutAllSessionsUseCase } from './use-cases/logout-all-sessions.usecase';
import { RefreshSessionUseCase } from './use-cases/refresh-session.usecase';
import { RequestOtpUseCase } from './use-cases/request-otp.usecase';
import { VerifyOtpUseCase } from './use-cases/verify-otp.usecase';

@Module({
  imports: [
    PassportModule,
    TypeOrmModule.forFeature([User, PhoneVerification, Group, GroupMember]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get<string>(
            'JWT_EXPIRATION',
            '3d',
          ) as JwtSignOptions['expiresIn'],
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        { ttl: 60000, limit: Number(config.get('THROTTLE_LIMIT', '10')) },
      ],
    }),
  ],
  controllers: [AuthController],
  providers: [
    JwtStrategy,
    ConsoleOtpSender,
    DisabledOtpSender,
    {
      provide: OTP_SENDER,
      inject: [ConfigService, ConsoleOtpSender, DisabledOtpSender],
      useFactory: (
        config: ConfigService,
        consoleSender: ConsoleOtpSender,
        disabledSender: DisabledOtpSender,
      ) => selectOtpSender(config, consoleSender, disabledSender),
    },
    RequestOtpUseCase,
    VerifyOtpUseCase,
    ExchangePersonalLinkUseCase,
    IssueAccessTokenUseCase,
    GetCurrentUserUseCase,
    RefreshSessionUseCase,
    LogoutAllSessionsUseCase,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: FullSessionGuard },
    { provide: APP_GUARD, useClass: GroupRoleGuard },
  ],
  exports: [IssueAccessTokenUseCase],
})
export class AuthModule {}
