import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "courier" | "support" | "admin";
  email_verified: boolean;
  locale: string;
  created_at: string | null;
};

export type RegisterInput = {
  name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirmation: string;
};

type AuthStatus = "loading" | "authenticated" | "guest";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  login: (input: { email: string; password: string; remember?: boolean }) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (input: { name?: string; phone?: string | null }) => Promise<User>;
  changePassword: (input: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) => Promise<void>;
  resendVerification: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const ME_KEY = ["me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  // No servidor (SSR) a query não corre: o estado inicial é "loading" nos dois lados.
  const me = useQuery({
    queryKey: ME_KEY,
    queryFn: async (): Promise<User | null> => {
      try {
        return (await api<{ data: User }>("/me")).data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  const user = me.data ?? null;
  const status: AuthStatus = me.isPending ? "loading" : user ? "authenticated" : "guest";

  const login = useCallback<AuthContextValue["login"]>(
    async (input) => {
      const { data } = await api<{ data: User }>("/auth/login", { method: "POST", body: input });
      queryClient.setQueryData(ME_KEY, data);
      return data;
    },
    [queryClient],
  );

  const register = useCallback<AuthContextValue["register"]>(
    async (input) => {
      const { data } = await api<{ data: User }>("/auth/register", { method: "POST", body: input });
      queryClient.setQueryData(ME_KEY, data);
      return data;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    queryClient.setQueryData(ME_KEY, null);
  }, [queryClient]);

  const updateProfile = useCallback<AuthContextValue["updateProfile"]>(
    async (input) => {
      const { data } = await api<{ data: User }>("/me", { method: "PATCH", body: input });
      queryClient.setQueryData(ME_KEY, data);
      return data;
    },
    [queryClient],
  );

  const changePassword = useCallback<AuthContextValue["changePassword"]>(async (input) => {
    await api("/me/password", { method: "PUT", body: input });
  }, []);

  const resendVerification = useCallback(async () => {
    await api("/auth/email/verification-notification", { method: "POST" });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      resendVerification,
    }),
    [user, status, login, register, logout, updateProfile, changePassword, resendVerification],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return context;
}
