/** Segregated contracts of the auth use-cases (one public method per interface). */
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AuthResponseDto, MeResponseDto } from '../dto/auth-response.dto';
import { OtpRequestedResponseDto } from '../dto/otp-requested-response.dto';
import { AuthenticatedUser } from '@/common/types/authenticated-user';

export interface RequestOtp {
  requestOtp(phone: string): Promise<OtpRequestedResponseDto>;
}

export interface VerifyOtp {
  verifyOtp(
    phone: string,
    code: string,
    name?: string,
  ): Promise<AuthResponseDto>;
}

export interface ExchangePersonalLink {
  exchangePersonalLink(token: string): Promise<AuthResponseDto>;
}

export interface IssueFullSession {
  issueFullSession(user: User): Promise<AuthResponseDto>;
}

export interface IssueGroupSession {
  issueGroupSession(user: User, member: GroupMember): Promise<AuthResponseDto>;
}

export interface GetCurrentUser {
  getCurrentUser(auth: AuthenticatedUser): Promise<MeResponseDto>;
}

export interface IssueDecoyGroupSession {
  issueDecoyGroupSession(
    name: string,
    phone: string,
    groupId: number,
  ): Promise<AuthResponseDto>;
}

export interface RefreshSession {
  refreshSession(auth: AuthenticatedUser): Promise<AuthResponseDto>;
}

export interface LogoutAllSessions {
  logoutAllSessions(userId: number): Promise<void>;
}
