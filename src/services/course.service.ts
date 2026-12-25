import { apiRequest } from "@/lib/api-client";
import type { PaginatedResult } from "@/types/api";
import type { User } from "@/types/auth";
import type {
  Course,
  CourseInvitation,
  CourseLeaderboardResponse,
  CourseListParams,
  CreateCoursePayload,
  GenerateInvitationPayload,
  LeaderboardFilterParams,
  UpdateCoursePayload,
} from "@/types/course";

const DEFAULT_META = {
  current_page: 1,
  per_page: 15,
  total: 0,
  total_pages: 1,
};

export const courseService = {
  async list(params?: CourseListParams): Promise<PaginatedResult<Course>> {
    const res = await apiRequest<Course[]>("/courses", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async get(id: number | string): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${id}`, {
      method: "GET",
    });
    return res.data;
  },

  async create(
    payload: CreateCoursePayload
  ): Promise<{ course: Course; message: string }> {
    const res = await apiRequest<Course>("/courses", {
      method: "POST",
      body: payload,
    });
    return { course: res.data, message: res.message };
  },

  async update(
    id: number | string,
    payload: UpdateCoursePayload
  ): Promise<{ course: Course; message: string }> {
    const res = await apiRequest<Course>(`/courses/${id}`, {
      method: "PUT",
      body: payload,
    });
    return { course: res.data, message: res.message };
  },

  async remove(id: number | string): Promise<{ message: string }> {
    const res = await apiRequest<null>(`/courses/${id}`, {
      method: "DELETE",
    });
    return { message: res.message };
  },

  async trashed(params?: CourseListParams): Promise<PaginatedResult<Course>> {
    const res = await apiRequest<Course[]>("/courses/trashed", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async restore(id: number | string): Promise<{ course: Course; message: string }> {
    const res = await apiRequest<Course>(`/courses/${id}/restore`, {
      method: "POST",
    });
    return { course: res.data, message: res.message };
  },

  async joinByCode(code: string): Promise<{ course: Course; message: string }> {
    const res = await apiRequest<{ course: Course }>("/courses/join", {
      method: "POST",
      body: { code },
    });
    return { course: res.data.course, message: res.message };
  },

  async students(
    courseId: number | string,
    params?: { q?: string; page?: number; per_page?: number }
  ): Promise<PaginatedResult<User>> {
    const res = await apiRequest<User[]>(`/courses/${courseId}/students`, {
      method: "GET",
      params,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? { ...DEFAULT_META, per_page: 20 },
      message: res.message,
    };
  },

  async removeStudent(
    courseId: number | string,
    userId: number | string
  ): Promise<{ message: string }> {
    const res = await apiRequest<null>(
      `/courses/${courseId}/students/${userId}`,
      {
        method: "DELETE",
      }
    );
    return { message: res.message };
  },

  async invitations(
    courseId: number | string,
    params?: { q?: string; is_active?: boolean; page?: number; per_page?: number }
  ): Promise<PaginatedResult<CourseInvitation>> {
    const res = await apiRequest<CourseInvitation[]>(
      `/courses/${courseId}/invitations`,
      {
        method: "GET",
        params,
      }
    );
    return {
      items: res.data ?? [],
      meta: res.meta ?? { ...DEFAULT_META, per_page: 20 },
      message: res.message,
    };
  },

  async generateInvitation(
    courseId: number | string,
    payload?: GenerateInvitationPayload
  ): Promise<{ invitation: CourseInvitation; message: string }> {
    const res = await apiRequest<CourseInvitation>(
      `/courses/${courseId}/invitations`,
      {
        method: "POST",
        body: payload ?? {},
      }
    );
    return { invitation: res.data, message: res.message };
  },

  async deactivateInvitation(
    courseId: number | string,
    invitationId: number | string
  ): Promise<{ invitation: CourseInvitation; message: string }> {
    const res = await apiRequest<CourseInvitation>(
      `/courses/${courseId}/invitations/${invitationId}/deactivate`,
      {
        method: "PATCH",
      }
    );
    return { invitation: res.data, message: res.message };
  },

  async leaderboard(
    courseId: number | string,
    params?: LeaderboardFilterParams
  ): Promise<CourseLeaderboardResponse> {
    const res = await apiRequest<CourseLeaderboardResponse>(
      `/courses/${courseId}/leaderboard`,
      {
        method: "GET",
        params: params as Record<string, string | number | undefined>,
      }
    );
    return res.data;
  },
};
