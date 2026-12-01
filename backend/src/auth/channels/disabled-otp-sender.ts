/** OtpSender used when no delivery channel is configured: code login is unavailable (503). */
import { Injectable } from '@nestjs/common';
import { OtpSender } from './otp-sender.interface';

@Injectable()
export class DisabledOtpSender implements OtpSender {
  readonly enabled = false;

  async sendCode(): Promise<{ devCode?: string }> {
    return Promise.resolve({});
  }
}
