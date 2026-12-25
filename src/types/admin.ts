import type { RoleName } from "./auth";

export interface AdminUserListParams {
  q?: string;
  role?: RoleName | "";
  is_active?: boolean;
  page?: number;
  per_page?: number;
}

export interface AdminStats {
  total_users: number;
  total_lecturers: number;
  total_students: number;
  total_courses: number;
  total_assignments: number;
  total_submissions: number;
}

export interface DailyReportParams {
  days?: number;
  from?: string;
  to?: string;
}

export interface DailyReportPoint {
  date: string;
  assignments_created: number;
  submissions_count: number;
  accepted_submissions_count: number;
}

export interface DailyReportResponse {
  summary: {
    from: string;
    to: string;
    days: number;
    total_assignments: number;
    total_submissions: number;
    total_accepted_submissions: number;
    avg_assignments_per_day: number;
    avg_submissions_per_day: number;
  };
  chart_data: DailyReportPoint[];
}

export interface Judge0MonitorReport {
  online: boolean;
  url: string;
  latency_ms: number | null;
  about: Record<string, unknown> | null;
  system_info: Record<string, unknown> | null;
  memory_summary: Record<string, unknown> | null;
  cpu_summary: Record<string, unknown> | null;
  workers: Array<Record<string, unknown>>;
  laravel_queue: {
    connection: string;
    pending_jobs: number;
    failed_jobs: number;
  };
}

export interface Judge0Settings {
  judge0_api_url: string;
  judge0_api_key: string | null;
  default_cpu_time_limit: number;
  default_memory_limit: number;
  max_submission_batch_size: number;
  polling_max_attempts: number;
  polling_interval_ms: number;
  enable_per_process_limits: boolean;
}

export interface Judge0ConfigResponse {
  settings: Judge0Settings;
  definitions: Record<string, unknown>;
  remote_config_info: Record<string, unknown> | null;
}

export type UpdateJudge0ConfigPayload = Partial<Judge0Settings>;
