/**
 * Validates the OTP (max 5 attempts, single use, 10 min) and returns a 'full' session.
 * Creates the account when the phone is new (name required -> 422, code not consumed).
 */
import {
  Injectable,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { PhoneVerification } from '@/modules/users/entities/phone-verification.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { IssueAccessTokenUseCase } from './issue-access-token.usecase';
import { VerifyOtp } from './interfaces';

const MAX_ATTEMPTS = 5;
const INVALID_CODE = 'Código inválido ou expirado';

@Injectable()
export class VerifyOtpUseCase implements VerifyOtp {
  constructor(
    @InjectRepository(PhoneVerification)
    private readonly verificationRepository: Repository<PhoneVerification>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly issueAccessToken: IssueAccessTokenUseCase,
  ) {}

  async verifyOtp(
    phone: string,
    code: string,
    name?: string,
  ): Promise<AuthResponseDto> {
    const verification = await this.findActiveVerification(phone);
    await this.assertCode(verification, code);

    let user = await this.userRepository.findOne({ where: { phone } });
    const newName = name?.trim();
    if (!user && !newName) {
      throw new UnprocessableEntityException(
        'Informe seu nome para criar a conta',
      );
    }
    await this.consume(verification);

    if (!user) {
      user = await this.userRepository.save(
        this.userRepository.create({
          name: newName as string,
          phone,
          active: true,
        }),
      );
    }
    if (!user.active) throw new UnauthorizedException(INVALID_CODE);
    if (!user.phoneVerifiedAt) user = await this.claimAccount(user);
    return this.issueAccessToken.issueFullSession(user);
  }

  /**
   * First proof of phone ownership: stamp it and bump token_version so any session or
   * link that someone obtained before the real owner verified becomes invalid.
   */
  private async claimAccount(user: User): Promise<User> {
    await this.userRepository.update(user.id, {
      phoneVerifiedAt: new Date(),
      tokenVersion: () => 'token_version + 1',
    });
    return this.userRepository.findOneByOrFail({ id: user.id });
  }

  private async findActiveVerification(
    phone: string,
  ): Promise<PhoneVerification> {
    const verification = await this.verificationRepository.findOne({
      where: { phone, consumedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (!verification) throw new UnauthorizedException(INVALID_CODE);
    return verification;
  }

  /**
   * Reserves one attempt atomically BEFORE comparing, so concurrent guesses cannot exceed
   * MAX_ATTEMPTS (the UPDATE only succeeds while attempts < max).
   */
  private async assertCode(
    verification: PhoneVerification,
    code: string,
  ): Promise<void> {
    const reserved = await this.verificationRepository
      .createQueryBuilder()
      .update()
      .set({ attempts: () => 'attempts + 1' })
      .where(
        'id = :id AND attempts < :max AND consumed_at IS NULL AND expires_at > now()',
        { id: verification.id, max: MAX_ATTEMPTS },
      )
      .execute();
    if (!reserved.affected) throw new UnauthorizedException(INVALID_CODE);
    const ok = await bcrypt.compare(code, verification.codeHash);
    if (!ok) throw new UnauthorizedException(INVALID_CODE);
  }

  private async consume(verification: PhoneVerification): Promise<void> {
    const result = await this.verificationRepository.update(
      { id: verification.id, consumedAt: IsNull() },
      { consumedAt: new Date() },
    );
    if (!result.affected) throw new UnauthorizedException(INVALID_CODE);
  }
}
