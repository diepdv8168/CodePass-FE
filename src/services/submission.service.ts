import { apiRequest } from "@/lib/api-client";
import type { PaginatedResult } from "@/types/api";
import type {
  Judge0Language,
  Judge0Status,
  Submission,
  SubmissionListParams,
  SubmissionPollingStatus,
  SubmitCodePayload,
} from "@/types/submission";

const DEFAULT_META = {
  current_page: 1,
  per_page: 20,
  total: 0,
  total_pages: 1,
};

export const submissionService = {
  async list(
    params?: SubmissionListParams
  ): Promise<PaginatedResult<Submission>> {
    const res = await apiRequest<Submission[]>("/submissions", {
      method: "GET",
      params: params as Record<string, string | number | undefined>,
    });
    return {
      items: res.data ?? [],
      meta: res.meta ?? DEFAULT_META,
      message: res.message,
    };
  },

  async get(id: number | string): Promise<Submission> {
    const res = await apiRequest<Submission>(`/submissions/${id}`, {
      method: "GET",
    });
    return res.data;
  },

  async submit(
    assignmentId: number | string,
    payload: SubmitCodePayload
  ): Promise<{ submission: Submission; message: string }> {
    const res = await apiRequest<Submission>(
      `/assignments/${assignmentId}/submit`,
      {
        method: "POST",
        body: payload,
      }
    );
    return { submission: res.data, message: res.message };
  },

  async status(id: number | string): Promise<SubmissionPollingStatus> {
    const res = await apiRequest<SubmissionPollingStatus>(
      `/submissions/${id}/status`,
      {
        method: "GET",
      }
    );
    return res.data;
  },

  async languages(): Promise<Judge0Language[]> {
    const res = await apiRequest<Judge0Language[]>("/judge0/languages", {
      method: "GET",
    });
    return res.data ?? [];
  },

  async statuses(): Promise<Judge0Status[]> {
    const res = await apiRequest<Judge0Status[]>("/judge0/statuses", {
      method: "GET",
    });
    return res.data ?? [];
  },
};
