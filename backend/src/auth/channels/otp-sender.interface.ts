/**
 * Port for delivering verification codes (Strategy + Dependency Inversion).
 * Implementations: ConsoleOtpSender (development only). SMS/WhatsApp senders can be added
 * later and selected through OTP_CHANNEL without touching the use-cases.
 */
export interface OtpSender {
  /** false when no delivery channel is usable in the current environment */
  readonly enabled: boolean;
  /** Delivers the code. May return devCode only for development channels. */
  sendCode(phone: string, code: string): Promise<{ devCode?: string }>;
}

export const OTP_SENDER = Symbol('OTP_SENDER');
