import { apiRequest } from "@/lib/api-client";
import type {
  AdminStats,
  AdminUserListParams,
  DailyReportParams,
  DailyReportResponse,
  Judge0ConfigResponse,
  Judge0MonitorReport,
  Judge0Settings,
  UpdateJudge0ConfigPayload,
} from "@/types/admin";
import type { PaginatedResult } from "@/types/api";
import type { RoleName, User } from "@/types/auth";

const DEFAULT_META = {
  current_page: 1,
  per_page: 20,
  total: 0,
  total_pages: 1,
};

export const adminService = {
  async listUsers(params?: AdminUserListParams): Promise<PaginatedResult<User>> {
    const res = await apiRequest<User[]>("/admin/users", {
      method: "GET",
      params: params as Record<string, string | number | boolean | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async updateUserRole(
    userId: number | string,
    role: RoleName
  ): Promise<{ user: User; message: string }> {
    const res = await apiRequest<{ user: User }>(
      `/admin/users/${userId}/role`,
      {
        method: "PATCH",
        body: { role },
      }
    );
    return { user: res.data.user, message: res.message };
  },

  async lockUser(
    userId: number | string
  ): Promise<{ user: User; message: string }> {
    const res = await apiRequest<{ user: User }>(
      `/admin/users/${userId}/lock`,
      {
        method: "PATCH",
      }
    );
    return { user: res.data.user, message: res.message };
  },

  async unlockUser(
    userId: number | string
  ): Promise<{ user: User; message: string }> {
    const res = await apiRequest<{ user: User }>(
      `/admin/users/${userId}/unlock`,
      {
        method: "PATCH",
      }
    );
    return { user: res.data.user, message: res.message };
  },

  async stats(): Promise<AdminStats> {
    const res = await apiRequest<AdminStats>("/admin/stats", {
      method: "GET",
    });
    return res.data;
  },

  async dailyStats(params?: DailyReportParams): Promise<DailyReportResponse> {
    const res = await apiRequest<DailyReportResponse>("/admin/stats/daily", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return res.data;
  },

  async judge0Monitor(): Promise<Judge0MonitorReport> {
    const res = await apiRequest<Judge0MonitorReport>("/admin/judge0/monitor", {
      method: "GET",
    });
    return res.data;
  },

  async getJudge0Config(): Promise<Judge0ConfigResponse> {
    const res = await apiRequest<Judge0ConfigResponse>("/admin/judge0/config", {
      method: "GET",
    });
    return res.data;
  },

  async updateJudge0Config(
    payload: UpdateJudge0ConfigPayload
  ): Promise<{ settings: Judge0Settings; message: string }> {
    const res = await apiRequest<{ settings: Judge0Settings }>(
      "/admin/judge0/config",
      {
        method: "PUT",
        body: payload,
      }
    );
    return { settings: res.data.settings, message: res.message };
  },
};
