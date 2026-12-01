/**
 * Generates a 6-digit code, stores only its bcrypt hash (10 min validity) and hands it
 * to the OtpSender. Rate limit per phone: 1 per 60s and 5 per hour. The response never
 * reveals whether the phone already has an account.
 */
import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import dayjs from '@/common/utils/dayjs';
import { PhoneVerification } from '@/modules/users/entities/phone-verification.entity';
import { OTP_SENDER, type OtpSender } from '../channels/otp-sender.interface';
import { OtpRequestedResponseDto } from '../dto/otp-requested-response.dto';
import { RequestOtp } from './interfaces';

export const OTP_TTL_SECONDS = 600;
const MIN_INTERVAL_SECONDS = 60;
const MAX_PER_HOUR = 5;

@Injectable()
export class RequestOtpUseCase implements RequestOtp {
  constructor(
    @InjectRepository(PhoneVerification)
    private readonly verificationRepository: Repository<PhoneVerification>,
    @Inject(OTP_SENDER) private readonly otpSender: OtpSender,
  ) {}

  async requestOtp(phone: string): Promise<OtpRequestedResponseDto> {
    if (!this.otpSender.enabled) {
      throw new ServiceUnavailableException(
        'Login por código indisponível. Use o link enviado pelo administrador.',
      );
    }
    await this.assertRateLimit(phone);

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.verificationRepository.save(
      this.verificationRepository.create({
        phone,
        codeHash: await bcrypt.hash(code, 10),
        expiresAt: dayjs().add(OTP_TTL_SECONDS, 'second').toDate(),
        attempts: 0,
        consumedAt: null,
      }),
    );

    const { devCode } = await this.otpSender.sendCode(phone, code);
    return {
      expiresInSeconds: OTP_TTL_SECONDS,
      ...(devCode ? { devCode } : {}),
    };
  }

  private async assertRateLimit(phone: string): Promise<void> {
    const lastHour = await this.verificationRepository.find({
      where: {
        phone,
        createdAt: MoreThan(dayjs().subtract(1, 'hour').toDate()),
      },
      order: { createdAt: 'DESC' },
    });
    const last = lastHour[0];
    const tooSoon =
      last &&
      dayjs().diff(dayjs(last.createdAt), 'second') < MIN_INTERVAL_SECONDS;
    if (tooSoon || lastHour.length >= MAX_PER_HOUR) {
      throw new HttpException(
        'Muitos pedidos de código. Aguarde um pouco e tente novamente.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
