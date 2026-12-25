import { apiRequest } from "@/lib/api-client";
import type { PaginatedResult } from "@/types/api";
import type {
  Assignment,
  AssignmentLeaderboardResponse,
  AssignmentListParams,
  CreateAssignmentPayload,
  CreateTestCasePayload,
  TestCase,
  UpdateAssignmentPayload,
} from "@/types/assignment";
import type { LeaderboardFilterParams } from "@/types/course";

const DEFAULT_META = {
  current_page: 1,
  per_page: 15,
  total: 0,
  total_pages: 1,
};

export const assignmentService = {
  async list(
    params?: AssignmentListParams
  ): Promise<PaginatedResult<Assignment>> {
    const res = await apiRequest<Assignment[]>("/assignments", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async get(id: number | string): Promise<Assignment> {
    const res = await apiRequest<Assignment>(`/assignments/${id}`, {
      method: "GET",
    });
    return res.data;
  },

  async create(
    payload: CreateAssignmentPayload
  ): Promise<{ assignment: Assignment; message: string }> {
    const res = await apiRequest<Assignment>("/assignments", {
      method: "POST",
      body: payload,
    });
    return { assignment: res.data, message: res.message };
  },

  async update(
    id: number | string,
    payload: UpdateAssignmentPayload
  ): Promise<{ assignment: Assignment; message: string }> {
    const res = await apiRequest<Assignment>(`/assignments/${id}`, {
      method: "PUT",
      body: payload,
    });
    return { assignment: res.data, message: res.message };
  },

  async remove(id: number | string): Promise<{ message: string }> {
    const res = await apiRequest<null>(`/assignments/${id}`, {
      method: "DELETE",
    });
    return { message: res.message };
  },

  async trashed(
    params?: AssignmentListParams
  ): Promise<PaginatedResult<Assignment>> {
    const res = await apiRequest<Assignment[]>("/assignments/trashed", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async restore(
    id: number | string
  ): Promise<{ assignment: Assignment; message: string }> {
    const res = await apiRequest<Assignment>(`/assignments/${id}/restore`, {
      method: "POST",
    });
    return { assignment: res.data, message: res.message };
  },

  async listTestCases(
    assignmentId: number | string,
    params?: { q?: string; is_sample?: boolean; page?: number; per_page?: number }
  ): Promise<PaginatedResult<TestCase>> {
    const res = await apiRequest<TestCase[]>(
      `/assignments/${assignmentId}/test-cases`,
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

  async getTestCase(testCaseId: number | string): Promise<TestCase> {
    const res = await apiRequest<TestCase>(`/test-cases/${testCaseId}`, {
      method: "GET",
    });
    return res.data;
  },

  async createTestCase(
    assignmentId: number | string,
    payload: CreateTestCasePayload
  ): Promise<{ testCase: TestCase; message: string }> {
    const res = await apiRequest<TestCase>(
      `/assignments/${assignmentId}/test-cases`,
      {
        method: "POST",
        body: payload,
      }
    );
    return { testCase: res.data, message: res.message };
  },

  async updateTestCase(
    testCaseId: number | string,
    payload: Partial<CreateTestCasePayload>
  ): Promise<{ testCase: TestCase; message: string }> {
    const res = await apiRequest<TestCase>(`/test-cases/${testCaseId}`, {
      method: "PUT",
      body: payload,
    });
    return { testCase: res.data, message: res.message };
  },

  async deleteTestCase(
    testCaseId: number | string
  ): Promise<{ message: string }> {
    const res = await apiRequest<null>(`/test-cases/${testCaseId}`, {
      method: "DELETE",
    });
    return { message: res.message };
  },

  async leaderboard(
    assignmentId: number | string,
    params?: LeaderboardFilterParams
  ): Promise<AssignmentLeaderboardResponse> {
    const res = await apiRequest<AssignmentLeaderboardResponse>(
      `/assignments/${assignmentId}/leaderboard`,
      {
        method: "GET",
        params: params as Record<string, string | number | undefined>,
      }
    );
    return res.data;
  },
};
