import type { Judge0Language, OverallSubmissionStatus } from "@/types/submission";

export const SEMESTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "2025-1", label: "Học kỳ 1 · 2025–2026 (2025-1)" },
  { value: "2025-2", label: "Học kỳ 2 · 2025–2026 (2025-2)" },
  { value: "2025-3", label: "Học kỳ Hè · 2025–2026 (2025-3)" },
  { value: "2026-1", label: "Học kỳ 1 · 2026–2027 (2026-1)" },
  { value: "2026-2", label: "Học kỳ 2 · 2026–2027 (2026-2)" },
  { value: "2026-3", label: "Học kỳ Hè · 2026–2027 (2026-3)" },
  { value: "2027-1", label: "Học kỳ 1 · 2027–2028 (2027-1)" },
  { value: "2027-2", label: "Học kỳ 2 · 2027–2028 (2027-2)" },
];

export const FALLBACK_JUDGE0_LANGUAGES: Judge0Language[] = [
  { id: 71, name: "Python (3.8.1)" },
  { id: 54, name: "C++ (GCC 9.2.0)" },
  { id: 50, name: "C (GCC 9.2.0)" },
  { id: 62, name: "Java (OpenJDK 13.0.1)" },
  { id: 63, name: "JavaScript (Node.js 12.14.0)" },
  { id: 68, name: "PHP (7.4.1)" },
  { id: 60, name: "Go (1.13.5)" },
  { id: 51, name: "C# (Mono 6.6.0.161)" },
];

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function toDateTimeLocalValue(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function toApiDateTime(localValue: string): string {
  if (!localValue) return "";
  const d = new Date(localValue);
  if (Number.isNaN(d.getTime())) return localValue;
  return d.toISOString();
}

export function formatSubmissionStatus(status: OverallSubmissionStatus): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
} {
  switch (status) {
    case "accepted":
      return { label: "Đạt (AC)", tone: "success" };
    case "partial":
      return { label: "Đạt một phần", tone: "warning" };
    case "pending":
      return { label: "Đang chờ", tone: "neutral" };
    case "running":
      return { label: "Đang chấm", tone: "warning" };
    case "wrong_answer":
      return { label: "Sai kết quả (WA)", tone: "danger" };
    case "compilation_error":
      return { label: "Lỗi biên dịch (CE)", tone: "danger" };
    case "runtime_error":
      return { label: "Lỗi thực thi (RE)", tone: "danger" };
    case "time_limit_exceeded":
      return { label: "Quá thời gian (TLE)", tone: "danger" };
    case "error":
    case "internal_error":
      return { label: "Lỗi chấm (Error)", tone: "danger" };
    default:
      return { label: status, tone: "neutral" };
  }
}

export function formatCourseStatus(status?: string | null): {
  label: string;
  tone: "success" | "neutral";
} {
  switch (status) {
    case "active":
      return { label: "Đang mở", tone: "success" };
    case "archived":
      return { label: "Lưu trữ", tone: "neutral" };
    default:
      return { label: status || "Lưu trữ", tone: "neutral" };
  }
}

export function formatAssignmentStatus(assignment: {
  status?: string | null;
  is_open?: boolean;
  start_time?: string | null;
  end_time?: string | null;
}): {
  label: string;
  tone: "success" | "accent" | "warning" | "danger" | "neutral";
} {
  if (assignment.status === "draft") {
    return { label: "Bản nháp", tone: "warning" };
  }
  if (assignment.status === "closed") {
    return { label: "Đã đóng", tone: "danger" };
  }
  if (assignment.status === "published") {
    if (assignment.is_open) {
      return { label: "Đang mở", tone: "success" };
    }
    const now = Date.now();
    const startMs = assignment.start_time
      ? new Date(assignment.start_time).getTime()
      : Number.NaN;
    const endMs = assignment.end_time
      ? new Date(assignment.end_time).getTime()
      : Number.NaN;

    if (!Number.isNaN(startMs) && now < startMs) {
      return { label: "Sắp mở", tone: "accent" };
    }
    if (!Number.isNaN(endMs) && now > endMs) {
      return { label: "Hết hạn", tone: "neutral" };
    }
    return { label: "Sắp mở", tone: "accent" };
  }
  if (assignment.is_open) {
    return { label: "Đang mở", tone: "success" };
  }
  return { label: assignment.status || "Đã đóng", tone: "neutral" };
}
