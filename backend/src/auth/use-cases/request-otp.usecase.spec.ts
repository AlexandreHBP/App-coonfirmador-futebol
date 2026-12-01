import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { RequestOtpUseCase } from './request-otp.usecase';

describe('RequestOtpUseCase', () => {
  const repo = { find: jest.fn(), save: jest.fn(), create: jest.fn((v) => v) };
  const sender = { enabled: true, sendCode: jest.fn() };
  const build = () => new RequestOtpUseCase(repo as never, sender as never);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T12:00:00Z'));
    sender.enabled = true;
    sender.sendCode.mockResolvedValue({ devCode: '123456' });
    repo.find.mockResolvedValue([]);
  });
  afterEach(() => jest.useRealTimers());

  it('stores a bcrypt hash (never the code) and returns devCode from the sender', async () => {
    const result = await build().requestOtp('5511999990000');

    expect(result).toEqual({ expiresInSeconds: 600, devCode: '123456' });
    const saved = repo.save.mock.calls[0][0];
    expect(saved.codeHash).toMatch(/^\$2[aby]\$/);
    expect(saved.expiresAt.toISOString()).toBe('2026-12-01T12:10:00.000Z');
    expect(sender.sendCode).toHaveBeenCalledWith(
      '5511999990000',
      expect.stringMatching(/^\d{6}$/),
    );
  });

  it('omits devCode when the sender does not return it', async () => {
    sender.sendCode.mockResolvedValue({});
    expect(await build().requestOtp('5511999990000')).toEqual({
      expiresInSeconds: 600,
    });
  });

  it('throws 503 when no channel is enabled', async () => {
    sender.enabled = false;
    await expect(build().requestOtp('5511999990000')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('throws 429 when asked again within 60 seconds', async () => {
    repo.find.mockResolvedValue([
      { createdAt: new Date('2026-12-01T11:59:30Z') },
    ]);
    await expect(build().requestOtp('5511999990000')).rejects.toMatchObject({
      status: 429,
    });
  });

  it('throws 429 after 5 requests in the last hour', async () => {
    repo.find.mockResolvedValue(
      Array.from({ length: 5 }, (_, i) => ({
        createdAt: new Date(Date.parse('2026-12-01T11:00:00Z') + i * 60000),
      })),
    );
    await expect(build().requestOtp('5511999990000')).rejects.toBeInstanceOf(
      HttpException,
    );
  });
});
