import type { Assignment, TestCase } from "./assignment";
import type { User } from "./auth";

export type OverallSubmissionStatus =
  | "pending"
  | "running"
  | "accepted"
  | "partial"
  | "wrong_answer"
  | "compilation_error"
  | "runtime_error"
  | "time_limit_exceeded"
  | "internal_error"
  | string;

export interface SubmissionResult {
  id: number;
  submission_id: number;
  test_case_id: number;
  judge0_token: string | null;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time: number | string | null;
  memory: number | null;
  status_id: number | null;
  status_description: string | null;
  score: number;
  passed: boolean;
  test_case?: TestCase;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface Submission {
  id: number;
  user_id: number;
  assignment_id: number;
  source_code: string;
  language_id: number;
  total_score: number;
  passed_count: number;
  total_count: number;
  overall_status: OverallSubmissionStatus;
  is_finished: boolean;
  submitted_at: string | null;
  user?: User;
  assignment?: Assignment;
  results?: SubmissionResult[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SubmissionPollingStatus {
  submission_id: number;
  overall_status: OverallSubmissionStatus;
  total_score: number;
  passed_count: number;
  total_count: number;
  is_finished: boolean;
}

export interface SubmissionListParams {
  q?: string;
  assignment_id?: number;
  course_id?: number;
  status?: string;
  page?: number;
  per_page?: number;
}

export interface SubmitCodePayload {
  source_code: string;
  language_id?: number;
}

export interface Judge0Language {
  id: number;
  name: string;
}

export interface Judge0Status {
  id: number;
  description: string;
}
