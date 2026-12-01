import api from "./api";
import type {
  AuthResponse,
  MeResponse,
  RequestOtpResult,
  User,
  VerifyOtpBody,
} from "@/types/models/user";

export const AuthService = {
  async requestOtp(phone: string): Promise<RequestOtpResult> {
    const { data } = await api.post<RequestOtpResult>("/v1/auth/otp/request", { phone });
    return data;
  },
  async verifyOtp(body: VerifyOtpBody): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/v1/auth/otp/verify", body);
    return data;
  },
  async loginWithLink(token: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/v1/auth/link", { token });
    return data;
  },
  async me(): Promise<MeResponse> {
    const { data } = await api.get<MeResponse>("/v1/auth/me");
    return data;
  },
  async refresh(): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/v1/auth/refresh");
    return data;
  },
  /** Revoga todas as sessões do usuário. O token é enviado explicitamente porque o chamador o descarta em seguida. */
  async logout(token: string): Promise<void> {
    await api.post("/v1/auth/logout", undefined, { headers: { Authorization: `Bearer ${token}` } });
  },
  async updateProfile(name: string): Promise<User> {
    const { data } = await api.patch<User>("/v1/users/me", { name });
    return data;
  },
};
