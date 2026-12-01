/**
 * Picks the OtpSender from OTP_CHANNEL. 'console' is a development-only channel (it echoes
 * the code in the API response): it must be requested explicitly and the app refuses to
 * boot with it in production. Unknown/empty channel = code login disabled.
 */
import { ConfigService } from '@nestjs/config';
import { OtpSender } from './otp-sender.interface';

export function selectOtpSender(
  config: ConfigService,
  consoleSender: OtpSender,
  disabledSender: OtpSender,
): OtpSender {
  const channel = config.get<string>('OTP_CHANNEL', 'none');
  if (channel !== 'console') return disabledSender;
  if (config.get<string>('NODE_ENV') === 'production') {
    throw new Error(
      'OTP_CHANNEL=console is not allowed when NODE_ENV=production',
    );
  }
  return consoleSender;
}
