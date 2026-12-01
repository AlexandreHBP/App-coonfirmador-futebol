import {
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { VerifyOtpUseCase } from './verify-otp.usecase';

describe('VerifyOtpUseCase', () => {
  const reserve = jest.fn();
  const queryBuilder = {
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    execute: reserve,
  };
  const verifications = {
    findOne: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => queryBuilder),
  };
  const users = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn((v) => ({ id: 9, ...v })),
    update: jest.fn(),
    findOneByOrFail: jest.fn(),
  };
  const tokens = { issueFullSession: jest.fn() };
  const build = () =>
    new VerifyOtpUseCase(
      verifications as never,
      users as never,
      tokens as never,
    );
  let hash: string;

  beforeAll(async () => {
    hash = await bcrypt.hash('123456', 4);
  });
  beforeEach(() => {
    jest.clearAllMocks();
    verifications.findOne.mockResolvedValue({
      id: 1,
      codeHash: hash,
      attempts: 0,
    });
    verifications.update.mockResolvedValue({ affected: 1 });
    reserve.mockResolvedValue({ affected: 1 });
    users.findOneByOrFail.mockImplementation(async ({ id }) => ({
      id,
      active: true,
      phoneVerifiedAt: new Date(),
    }));
    tokens.issueFullSession.mockResolvedValue({ accessToken: 't' });
  });

  it('rejects when there is no active verification (expired/consumed)', async () => {
    verifications.findOne.mockResolvedValue(null);
    await expect(build().verifyOtp('55', '123456')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects without comparing when the atomic attempt reservation fails (5 attempts / race)', async () => {
    reserve.mockResolvedValue({ affected: 0 });
    await expect(build().verifyOtp('55', '123456')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verifications.update).not.toHaveBeenCalled();
    expect(users.findOne).not.toHaveBeenCalled();
  });

  it('reserves the attempt in SQL BEFORE comparing and rejects a wrong code', async () => {
    await expect(build().verifyOtp('55', '000000')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(queryBuilder.where).toHaveBeenCalledWith(
      expect.stringContaining('attempts < :max'),
      { id: 1, max: 5 },
    );
    const [setArg] = queryBuilder.set.mock.calls[0];
    expect(setArg.attempts()).toBe('attempts + 1');
    expect(verifications.update).not.toHaveBeenCalled();
  });

  it('requires a name for a new phone WITHOUT consuming the code', async () => {
    users.findOne.mockResolvedValue(null);
    await expect(build().verifyOtp('55', '123456')).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(verifications.update).not.toHaveBeenCalled();
  });

  it('creates the account for a new phone and marks it verified', async () => {
    users.findOne.mockResolvedValue(null);
    users.save.mockImplementation(async (u) => u);
    await build().verifyOtp('55', '123456', ' Ana ');
    expect(users.create).toHaveBeenCalledWith({
      name: 'Ana',
      phone: '55',
      active: true,
    });
    expect(verifications.update).toHaveBeenCalled();
    expect(users.update).toHaveBeenCalledWith(9, {
      phoneVerifiedAt: expect.any(Date),
      tokenVersion: expect.any(Function),
    });
    expect(tokens.issueFullSession).toHaveBeenCalled();
  });

  it('is single use: fails when the atomic consume affects no row', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: new Date(),
    });
    verifications.update.mockResolvedValue({ affected: 0 });
    await expect(build().verifyOtp('55', '123456')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('logs in an existing verified user without touching phoneVerifiedAt', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: new Date(),
    });
    await build().verifyOtp('55', '123456');
    expect(users.update).not.toHaveBeenCalled();
    expect(tokens.issueFullSession).toHaveBeenCalled();
  });

  it('verifies the phone of an unverified user and bumps token_version (kills squatter sessions)', async () => {
    users.findOne.mockResolvedValue({
      id: 1,
      active: true,
      phoneVerifiedAt: null,
    });
    await build().verifyOtp('55', '123456');
    const [id, patch] = users.update.mock.calls[0];
    expect(id).toBe(1);
    expect(patch.phoneVerifiedAt).toBeInstanceOf(Date);
    expect(patch.tokenVersion()).toBe('token_version + 1');
    expect(users.findOneByOrFail).toHaveBeenCalledWith({ id: 1 });
  });

  it('rejects inactive users', async () => {
    users.findOne.mockResolvedValue({ id: 1, active: false });
    await expect(build().verifyOtp('55', '123456')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
