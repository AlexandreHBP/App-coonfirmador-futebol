import { ConsoleOtpSender } from './console-otp-sender';
import { DisabledOtpSender } from './disabled-otp-sender';
import { selectOtpSender } from './select-otp-sender';

const cfg = (env: Record<string, string | undefined>) =>
  ({ get: (k: string, d?: string) => env[k] ?? d }) as never;

describe('ConsoleOtpSender', () => {
  it.each([
    [{ NODE_ENV: 'development', OTP_CHANNEL: 'console' }, true],
    [{ NODE_ENV: 'development' }, false],
    [{ NODE_ENV: 'development', OTP_CHANNEL: 'none' }, false],
    [{ NODE_ENV: 'production', OTP_CHANNEL: 'console' }, false],
    [{ NODE_ENV: 'test', OTP_CHANNEL: 'console' }, false],
  ])('enabled for %j = %s (needs BOTH development and console)', (env, on) => {
    expect(new ConsoleOtpSender(cfg(env)).enabled).toBe(on);
  });

  it('only returns devCode when enabled', async () => {
    const on = new ConsoleOtpSender(
      cfg({ NODE_ENV: 'development', OTP_CHANNEL: 'console' }),
    );
    const off = new ConsoleOtpSender(cfg({ NODE_ENV: 'development' }));
    await expect(on.sendCode('55', '123456')).resolves.toEqual({
      devCode: '123456',
    });
    await expect(off.sendCode('55', '123456')).resolves.toEqual({});
  });
});

describe('selectOtpSender', () => {
  const consoleSender = new ConsoleOtpSender(cfg({}));
  const disabled = new DisabledOtpSender();

  it('uses the console channel only when OTP_CHANNEL=console', () => {
    expect(
      selectOtpSender(
        cfg({ OTP_CHANNEL: 'console', NODE_ENV: 'development' }),
        consoleSender,
        disabled,
      ),
    ).toBe(consoleSender);
    expect(selectOtpSender(cfg({}), consoleSender, disabled)).toBe(disabled);
    expect(disabled.enabled).toBe(false);
  });

  it('refuses to boot with the console channel in production', () => {
    expect(() =>
      selectOtpSender(
        cfg({ OTP_CHANNEL: 'console', NODE_ENV: 'production' }),
        consoleSender,
        disabled,
      ),
    ).toThrow();
  });
});
