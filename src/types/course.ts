import type { Assignment } from "./assignment";
import type { User } from "./auth";

export type CourseStatus = "active" | "archived";

export interface Course {
  id: number;
  user_id: number;
  name: string;
  code: string;
  description: string | null;
  semester: string;
  status: CourseStatus;
  students_count?: number;
  enrolled_at?: string | null;
  lecturer?: User;
  assignments?: Assignment[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CourseInvitation {
  id: number;
  course_id: number;
  code: string;
  max_uses: number | null;
  uses_count: number;
  expires_at: string | null;
  is_active: boolean;
  is_valid: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CourseListParams {
  q?: string;
  status?: string;
  semester?: string;
  page?: number;
  per_page?: number;
}

export interface CreateCoursePayload {
  name: string;
  code: string;
  description?: string | null;
  semester: string;
  lecturer_id?: number | null;
}

export interface UpdateCoursePayload {
  name?: string;
  code?: string;
  description?: string | null;
  semester?: string;
  status?: CourseStatus | string;
  lecturer_id?: number | null;
}

export interface GenerateInvitationPayload {
  max_uses?: number | null;
  expires_at?: string | null;
}

export interface LeaderboardFilterParams {
  q?: string;
  rank?: number;
  max_rank?: number;
  min_score?: number;
  limit?: number;
}

export interface LeaderboardUserSummary {
  id: number;
  name: string;
  student_id: string | null;
  avatar: string | null;
}

export interface CourseLeaderboardEntry {
  rank: number;
  user_id: number;
  total_score: number;
  assignments_completed: number;
  total_submissions: number;
  earliest_time: string | null;
  user: LeaderboardUserSummary | null;
}

export interface CourseLeaderboardResponse {
  course: {
    course_id: number;
    course_name: string;
    course_code: string;
    assignments_count: number;
    max_total_score: number;
    total_ranked_students: number;
  };
  leaderboard: CourseLeaderboardEntry[];
}
