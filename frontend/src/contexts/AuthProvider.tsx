/**
 * Sessão do usuário: token JWT, usuário, escopo ('full' = telefone verificado,
 * 'group' = acesso por link/convite, restrito a um grupo) e ações de login.
 */
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthService } from "@/services/auth.service";
import { TOKEN_KEY, UNAUTHORIZED_EVENT, USER_KEY } from "@/services/api";
import type { AuthResponse, SessionScope, User, VerifyOtpBody } from "@/types/models/user";

interface StoredSession {
  user: User;
  scope: SessionScope;
  groupId: number | null;
}

export interface AuthContextValue {
  user: User | null;
  scope: SessionScope | null;
  groupId: number | null;
  isAuthenticated: boolean;
  loading: boolean;
  loginWithOtp: (body: VerifyOtpBody) => Promise<AuthResponse>;
  loginWithLink: (token: string) => Promise<AuthResponse>;
  setSession: (auth: AuthResponse) => void;
  updateUser: (user: User) => void;
  logout: () => void;
}

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStored(): StoredSession | null {
  if (!localStorage.getItem(TOKEN_KEY)) return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<StoredSession | null>(readStored);
  const [loading, setLoading] = useState<boolean>(() => !!localStorage.getItem(TOKEN_KEY));

  const persist = useCallback((token: string | null, next: StoredSession | null) => {
    if (token && next) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    setSessionState(next);
  }, []);

  const setSession = useCallback(
    (auth: AuthResponse) => persist(auth.accessToken, { user: auth.user, scope: auth.scope, groupId: auth.groupId }),
    [persist],
  );

  const logout = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) void AuthService.logout(token).catch(() => undefined); // revogação best-effort
    persist(null, null);
  }, [persist]);

  // Renovação simples: troca o token por um novo ao abrir o app e a cada 6h.
  useEffect(() => {
    if (!session) return;
    const renew = () =>
      AuthService.refresh()
        .then((auth) => persist(auth.accessToken, { user: auth.user, scope: auth.scope, groupId: auth.groupId }))
        .catch(() => undefined); // 401 já limpa a sessão pelo evento de não autorizado
    const timer = window.setInterval(() => void renew(), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [session, persist]);

  // Revalida a sessão ao abrir o app.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    AuthService.me()
      .then(({ scope, groupId, ...user }) => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return undefined;
        persist(token, { user, scope, groupId });
        return AuthService.refresh();
      })
      .then((auth) => {
        if (auth) persist(auth.accessToken, { user: auth.user, scope: auth.scope, groupId: auth.groupId });
      })
      .catch(() => undefined) // 401 já limpa a sessão pelo evento abaixo
      .finally(() => setLoading(false));
  }, [persist]);

  useEffect(() => {
    const onUnauthorized = () => setSessionState(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const loginWithOtp = useCallback(
    async (body: VerifyOtpBody) => {
      const auth = await AuthService.verifyOtp(body);
      setSession(auth);
      return auth;
    },
    [setSession],
  );

  const loginWithLink = useCallback(
    async (token: string) => {
      const auth = await AuthService.loginWithLink(token);
      setSession(auth);
      return auth;
    },
    [setSession],
  );

  const updateUser = useCallback(
    (user: User) => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && session) persist(token, { ...session, user });
    },
    [persist, session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      scope: session?.scope ?? null,
      groupId: session?.groupId ?? null,
      isAuthenticated: !!session,
      loading,
      loginWithOtp,
      loginWithLink,
      setSession,
      updateUser,
      logout,
    }),
    [session, loading, loginWithOtp, loginWithLink, setSession, updateUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
