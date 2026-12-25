import type { Course, LeaderboardUserSummary } from "./course";

export type AssignmentStatus = "draft" | "published" | "closed";

export interface TestCase {
  id: number;
  assignment_id: number;
  input?: string;
  expected_output?: string;
  score: number;
  is_sample: boolean;
  order: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface Assignment {
  id: number;
  course_id?: number;
  title: string;
  description?: string;
  language_id?: number;
  language_name?: string;
  max_score?: number;
  time_limit?: number;
  memory_limit?: number;
  max_submissions?: number | null;
  start_time?: string | null;
  end_time?: string | null;
  status?: AssignmentStatus;
  plagiarism_check?: boolean;
  is_open?: boolean;
  course?: Course;
  test_cases?: TestCase[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AssignmentListParams {
  q?: string;
  course_id?: number;
  status?: AssignmentStatus | "";
  language_id?: number;
  page?: number;
  per_page?: number;
}

export interface CreateAssignmentPayload {
  course_id: number;
  title: string;
  description: string;
  language_id: number;
  language_name: string;
  max_score?: number;
  time_limit?: number;
  memory_limit?: number;
  max_submissions?: number | null;
  start_time: string;
  end_time: string;
  status?: AssignmentStatus;
  plagiarism_check?: boolean;
}

export type UpdateAssignmentPayload = Partial<CreateAssignmentPayload>;

export interface CreateTestCasePayload {
  input: string;
  expected_output: string;
  score: number;
  is_sample?: boolean;
  order?: number;
}

export interface AssignmentLeaderboardEntry {
  rank: number;
  user_id: number;
  max_score: number;
  submissions_count: number;
  earliest_time: string | null;
  user: LeaderboardUserSummary | null;
}

export interface AssignmentLeaderboardResponse {
  assignment: {
    id: number;
    title: string;
    max_score: number;
  };
  leaderboard: AssignmentLeaderboardEntry[];
}
