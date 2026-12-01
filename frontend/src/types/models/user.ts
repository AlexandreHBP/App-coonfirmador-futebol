export type SessionScope = "full" | "group";

export interface User {
  id: number;
  name: string;
  phone: string;
  phoneVerified: boolean;
}

export interface MeResponse extends User {
  scope: SessionScope;
  groupId: number | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
  scope: SessionScope;
  groupId: number | null;
}

export interface RequestOtpResult {
  expiresInSeconds: number;
  devCode?: string;
}

export interface VerifyOtpBody {
  phone: string;
  code: string;
  name?: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
