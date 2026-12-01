/**
 * Development-only OtpSender: logs the code and returns it as devCode.
 * Enabled ONLY when NODE_ENV=development AND OTP_CHANNEL=console (explicit opt-in), so the
 * code never leaks from a misconfigured or production environment.
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpSender } from './otp-sender.interface';

@Injectable()
export class ConsoleOtpSender implements OtpSender {
  private readonly logger = new Logger(ConsoleOtpSender.name);

  constructor(private readonly config: ConfigService) {}

  get enabled(): boolean {
    return (
      this.config.get<string>('NODE_ENV') === 'development' &&
      this.config.get<string>('OTP_CHANNEL') === 'console'
    );
  }

  async sendCode(phone: string, code: string): Promise<{ devCode?: string }> {
    if (!this.enabled) return Promise.resolve({});
    this.logger.warn(`[DEV ONLY] OTP for ${phone}: ${code}`);
    return Promise.resolve({ devCode: code });
  }
}
