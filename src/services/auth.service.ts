import { apiRequest } from "@/lib/api-client";
import { clearAccessToken, setAccessToken } from "@/lib/token";
import type {
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponseData,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  User,
  VerifyOtpPayload,
} from "@/types/auth";

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponseData> {
    const res = await apiRequest<LoginResponseData>("/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    setAccessToken(res.data.access_token);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<{ message: string }> {
    const res = await apiRequest<null>("/auth/register", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    return { message: res.message };
  },

  async me(): Promise<User> {
    const res = await apiRequest<{ user: User }>("/auth/me", {
      method: "GET",
    });
    return res.data.user;
  },

  async updateProfile(
    payload: UpdateProfilePayload
  ): Promise<{ user: User; message: string }> {
    const res = await apiRequest<{ user: User }>("/auth/me", {
      method: "PUT",
      body: payload,
    });
    return { user: res.data.user, message: res.message };
  },

  async changePassword(
    payload: ChangePasswordPayload
  ): Promise<{ message: string }> {
    const res = await apiRequest<null>("/auth/password", {
      method: "PUT",
      body: payload,
    });
    return { message: res.message };
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<null>("/auth/logout", {
        method: "POST",
      });
    } finally {
      clearAccessToken();
    }
  },

  async forgotPassword(
    payload: ForgotPasswordPayload
  ): Promise<{ message: string; expires_in_minutes?: number }> {
    const res = await apiRequest<{ expires_in_minutes?: number } | null>(
      "/auth/forgot-password",
      {
        method: "POST",
        body: payload,
        skipAuth: true,
      }
    );
    return {
      message: res.message,
      expires_in_minutes: res.data?.expires_in_minutes,
    };
  },

  async verifyOtp(payload: VerifyOtpPayload): Promise<{ message: string }> {
    const res = await apiRequest<null>("/auth/verify-otp", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    return { message: res.message };
  },

  async resetPassword(
    payload: ResetPasswordPayload
  ): Promise<{ message: string }> {
    const res = await apiRequest<null>("/auth/reset-password", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    return { message: res.message };
  },
};
