"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/cn";
import { formatDateTime, formatSubmissionStatus } from "@/lib/format";
import { assignmentService } from "@/services/assignment.service";
import { courseService } from "@/services/course.service";
import { submissionService } from "@/services/submission.service";
import { ApiRequestError, type PaginationMeta } from "@/types/api";
import type { Assignment } from "@/types/assignment";
import type { User } from "@/types/auth";
import type { Course } from "@/types/course";
import type { Submission } from "@/types/submission";

type StaffMode = "attempts" | "by_student";

const EMPTY_META: PaginationMeta = {
  current_page: 1,
  per_page: 12,
  total: 0,
  total_pages: 1,
};

const QUICK_STATUS_FILTERS = [
  { value: "", label: "Tất cả" },
  { value: "accepted", label: "Đạt (AC)" },
  { value: "partial", label: "Đạt một phần" },
  { value: "wrong_answer", label: "Sai (WA)" },
  { value: "error", label: "Lỗi chấm" },
  { value: "pending", label: "Đang chờ" },
  { value: "running", label: "Đang chấm" },
];

export default function SubmissionsPage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");

  const [staffMode, setStaffMode] = useState<StaffMode>("attempts");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  // Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState("");

  // Student-grouped mode data
  const [enrolledStudents, setEnrolledStudents] = useState<User[]>([]);
  const [assignmentAttempts, setAssignmentAttempts] = useState<Submission[]>(
    []
  );
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const visibleAssignments = useMemo(() => {
    if (!courseFilter) return assignments;
    return assignments.filter((a) => String(a.course_id) === courseFilter);
  }, [assignments, courseFilter]);

  const selectedAssignment = useMemo(
    () => assignments.find((a) => String(a.id) === assignmentFilter) ?? null,
    [assignments, assignmentFilter]
  );

  const fetchSubmissions = useCallback(
    async (opts?: {
      page?: number;
      status?: string;
      courseId?: string;
      assignmentId?: string;
    }) => {
      const targetPage = opts?.page ?? 1;
      const targetStatus = opts?.status ?? statusFilter;
      const targetCourse = opts?.courseId ?? courseFilter;
      const targetAssignment = opts?.assignmentId ?? assignmentFilter;

      setLoading(true);
      setError(null);
      try {
        const res = await submissionService.list({
          q: query.trim() || undefined,
          status: targetStatus || undefined,
          course_id: targetCourse ? Number(targetCourse) : undefined,
          assignment_id: targetAssignment
            ? Number(targetAssignment)
            : undefined,
          page: targetPage,
          per_page: 12,
        });
        setSubmissions(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Không thể tải danh sách bài nộp."
        );
      } finally {
        setLoading(false);
      }
    },
    [query, statusFilter, courseFilter, assignmentFilter]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      submissionService.list({ page: 1, per_page: 12 }),
      courseService.list({ per_page: 100 }).catch(() => null),
      assignmentService.list({ per_page: 100 }).catch(() => null),
    ])
      .then(([subRes, courseRes, assignRes]) => {
        if (!active) return;
        setSubmissions(subRes.items);
        setMeta(subRes.meta);
        if (courseRes) setCourses(courseRes.items);
        if (assignRes) setAssignments(assignRes.items);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải danh sách bài nộp."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load aggregated student summary whenever staff switches to "by_student" with a chosen assignment
  useEffect(() => {
    if (!isStaff || staffMode !== "by_student" || !selectedAssignment) {
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setLoadingSummary(true);
        setError(null);
      }
    });

    Promise.all([
      selectedAssignment.course_id
        ? courseService
            .students(selectedAssignment.course_id, { per_page: 100 })
            .catch(() => null)
        : Promise.resolve(null),
      submissionService.list({
        assignment_id: selectedAssignment.id,
        per_page: 100,
      }),
    ])
      .then(([studentsRes, subsRes]) => {
        if (!active) return;
        setEnrolledStudents(studentsRes?.items ?? []);
        setAssignmentAttempts(subsRes.items);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải tổng hợp sinh viên theo bài tập."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSummary(false);
      });

    return () => {
      active = false;
    };
  }, [isStaff, staffMode, selectedAssignment]);

  const studentSummaryRows = useMemo(() => {
    const map = new Map<
      number,
      {
        userId: number;
        name: string;
        studentId: string | null;
        attempts: number;
        bestScore: number;
        bestSubmission: Submission | null;
        latestSubmission: Submission | null;
      }
    >();

    for (const sv of enrolledStudents) {
      map.set(sv.id, {
        userId: sv.id,
        name: sv.name,
        studentId: sv.student_id ?? null,
        attempts: 0,
        bestScore: 0,
        bestSubmission: null,
        latestSubmission: null,
      });
    }

    for (const sub of assignmentAttempts) {
      const existing = map.get(sub.user_id) ?? {
        userId: sub.user_id,
        name: sub.user?.name || "Sinh viên",
        studentId: sub.user?.student_id ?? null,
        attempts: 0,
        bestScore: 0,
        bestSubmission: null,
        latestSubmission: null,
      };
      existing.attempts += 1;
      if (
        !existing.latestSubmission ||
        (sub.submitted_at ?? "") >
          (existing.latestSubmission.submitted_at ?? "")
      ) {
        existing.latestSubmission = sub;
      }
      if (
        !existing.bestSubmission ||
        sub.total_score > existing.bestScore ||
        (sub.total_score === existing.bestScore &&
          sub.overall_status === "accepted")
      ) {
        existing.bestScore = sub.total_score;
        existing.bestSubmission = sub;
      }
      map.set(sub.user_id, existing);
    }

    const q = query.trim().toLowerCase();
    return Array.from(map.values())
      .filter((row) => {
        if (!q) return true;
        return (
          row.name.toLowerCase().includes(q) ||
          (row.studentId ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.attempts === 0 && b.attempts > 0) return 1;
        if (a.attempts > 0 && b.attempts === 0) return -1;
        if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
        return a.name.localeCompare(b.name);
      });
  }, [enrolledStudents, assignmentAttempts, query]);

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    if (staffMode === "attempts") {
      void fetchSubmissions({ page: 1 });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            {isStaff ? "Bài nộp & Giám sát chấm" : "Lịch sử làm bài"}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {isStaff
              ? "Xem nhật ký lượt chấm toàn hệ thống hoặc tổng hợp điểm cao nhất theo từng sinh viên của một bài tập."
              : "Theo dõi kết quả chấm Judge0 cho các bài tập bạn đã nộp."}
          </p>
        </div>

        {isStaff ? (
          <SegmentedTabs<StaffMode>
            value={staffMode}
            onChange={setStaffMode}
            options={[
              { value: "attempts", label: "Tất cả lượt nộp" },
              { value: "by_student", label: "Theo sinh viên" },
            ]}
          />
        ) : null}
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}

      <Panel>
        <div className="space-y-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <form
            onSubmit={handleFilter}
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isStaff ? "Tìm bài tập, MSSV..." : "Tìm bài tập..."
                }
                className="pl-9"
              />
            </div>

            <Select
              value={courseFilter}
              onChange={(e) => {
                const nextCourse = e.target.value;
                setCourseFilter(nextCourse);
                let nextAssign = assignmentFilter;
                if (
                  assignmentFilter &&
                  nextCourse &&
                  !assignments.some(
                    (a) =>
                      String(a.id) === assignmentFilter &&
                      String(a.course_id) === nextCourse
                  )
                ) {
                  nextAssign = "";
                  setAssignmentFilter("");
                }
                if (staffMode === "attempts") {
                  void fetchSubmissions({
                    page: 1,
                    courseId: nextCourse,
                    assignmentId: nextAssign,
                  });
                }
              }}
              className="sm:w-52 shrink-0"
            >
              <option value="">Tất cả môn học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name}
                </option>
              ))}
            </Select>

            <Select
              value={assignmentFilter}
              onChange={(e) => {
                const nextAssign = e.target.value;
                setAssignmentFilter(nextAssign);
                if (staffMode === "attempts") {
                  void fetchSubmissions({ page: 1, assignmentId: nextAssign });
                }
              }}
              className="sm:w-60 shrink-0"
            >
              <option value="">
                {staffMode === "by_student"
                  ? "Chọn 1 bài tập để tổng hợp..."
                  : "Tất cả bài tập"}
              </option>
              {visibleAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </Select>

            {staffMode === "attempts" ? (
              <Button type="submit" variant="secondary" className="shrink-0">
                Tìm kiếm
              </Button>
            ) : null}
          </form>

          {staffMode === "attempts" ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_STATUS_FILTERS.map((opt) => {
                const active = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      void fetchSubmissions({ page: 1, status: opt.value });
                    }}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent-solid)] bg-[var(--accent-tint)] text-[var(--accent-solid)]"
                        : "border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {isStaff && staffMode === "by_student" ? (
          !selectedAssignment ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="Chọn một bài tập để xem tổng hợp theo sinh viên"
                description="Chọn Môn học và Bài tập ở thanh lọc phía trên để xem điểm cao nhất, số lượt nộp và danh sách sinh viên chưa nộp."
              />
            </div>
          ) : loadingSummary ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : studentSummaryRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="Không có dữ liệu sinh viên"
                description="Lớp học chưa có sinh viên hoặc chưa có lượt nộp nào khớp từ khóa."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Sinh viên</th>
                    <th className="w-28 px-3 py-3">MSSV</th>
                    <th className="w-36 px-3 py-3 text-center">Kết quả tốt nhất</th>
                    <th className="w-24 px-3 py-3 text-right">Số lượt nộp</th>
                    <th className="w-28 px-3 py-3 text-right">Điểm cao nhất</th>
                    <th className="w-36 px-4 py-3 text-right">Nộp gần nhất</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {studentSummaryRows.map((row) => {
                    const targetSub =
                      row.bestSubmission ?? row.latestSubmission;
                    const sMeta = targetSub
                      ? formatSubmissionStatus(targetSub.overall_status)
                      : null;
                    return (
                      <tr
                        key={row.userId}
                        role={targetSub ? "link" : undefined}
                        tabIndex={targetSub ? 0 : undefined}
                        onClick={() => {
                          if (targetSub) {
                            router.push(`/submissions/${targetSub.id}`);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (
                            targetSub &&
                            (e.key === "Enter" || e.key === " ")
                          ) {
                            e.preventDefault();
                            router.push(`/submissions/${targetSub.id}`);
                          }
                        }}
                        className={
                          targetSub
                            ? "cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors"
                            : "bg-[var(--surface-sunken)]/20"
                        }
                      >
                        <td className="px-5 py-3.5 align-middle truncate font-medium text-[var(--ink-primary)]">
                          {row.name}
                        </td>
                        <td className="px-5 py-3.5 align-middle whitespace-nowrap font-mono text-xs text-[var(--ink-secondary)]">
                          {row.studentId || "—"}
                        </td>
                        <td className="px-5 py-3.5 align-middle text-center whitespace-nowrap">
                          {sMeta ? (
                            <Badge tone={sMeta.tone}>{sMeta.label}</Badge>
                          ) : (
                            <Badge tone="neutral">Chưa nộp</Badge>
                          )}
                        </td>
                        <td className="px-5 py-3.5 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                          {row.attempts}
                        </td>
                        <td className="px-5 py-3.5 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                          {row.attempts > 0
                            ? `${row.bestScore}/${selectedAssignment.max_score ?? 100}`
                            : "—"}
                        </td>
                        <td className="px-5 py-3.5 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                          {formatDateTime(row.latestSubmission?.submitted_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileCheck2 className="h-5 w-5" strokeWidth={1.75} />}
              title="Chưa có bài nộp nào"
              description="Thử thay đổi bộ lọc hoặc nộp mã nguồn từ trang chi tiết bài tập."
            />
          </div>
        ) : !isStaff ? (
          <>
            <div className="divide-y divide-[var(--border-subtle)]">
              {submissions.map((sub) => {
                const statusMeta = formatSubmissionStatus(sub.overall_status);
                const isAc = sub.overall_status === "accepted";
                const isPartial = sub.overall_status === "partial";
                const isWaiting =
                  sub.overall_status === "pending" ||
                  sub.overall_status === "running";

                return (
                  <Link
                    key={sub.id}
                    href={`/submissions/${sub.id}`}
                    className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[var(--surface-sunken)]/55 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={
                          isAc
                            ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                            : isPartial
                              ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                              : isWaiting
                                ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-sunken)] text-[var(--ink-secondary)]"
                                : "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"
                        }
                      >
                        {isAc ? (
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.9} />
                        ) : isPartial ? (
                          <AlertCircle className="h-4 w-4" strokeWidth={1.9} />
                        ) : isWaiting ? (
                          <Clock className="h-4 w-4" strokeWidth={1.9} />
                        ) : (
                          <XCircle className="h-4 w-4" strokeWidth={1.9} />
                        )}
                      </span>

                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)] transition-colors">
                          {sub.assignment?.title || "Bài tập lập trình"}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-secondary)]">
                          <span className="font-mono tabular-nums">
                            {sub.passed_count}/{sub.total_count} test đạt
                          </span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {formatDateTime(sub.submitted_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                        {sub.total_score}đ
                      </span>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-solid)]">
                        Chi tiết
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <Pagination
              meta={meta}
              loading={loading}
              itemLabel="lượt nộp"
              onPageChange={(page) => void fetchSubmissions({ page })}
            />
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Bài tập</th>
                    {isStaff ? <th className="w-44 px-3 py-3">Sinh viên</th> : null}
                    <th className="w-36 px-3 py-3 text-center">Trạng thái</th>
                    <th className="w-20 px-3 py-3 text-right">Test đạt</th>
                    <th className="w-16 px-3 py-3 text-right">Điểm</th>
                    <th className="w-36 px-4 py-3 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {submissions.map((sub) => {
                    const statusMeta = formatSubmissionStatus(
                      sub.overall_status
                    );
                    return (
                      <tr
                        key={sub.id}
                        role="link"
                        tabIndex={0}
                        onClick={() => router.push(`/submissions/${sub.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            router.push(`/submissions/${sub.id}`);
                          }
                        }}
                        className="cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-solid)]"
                      >
                        <td className="px-4 py-3.5 align-middle truncate font-medium text-[var(--ink-primary)]">
                          {sub.assignment?.title || "Bài tập lập trình"}
                        </td>
                        {isStaff ? (
                          <td className="px-3 py-3.5 align-middle truncate text-xs text-[var(--ink-secondary)]">
                            {sub.user?.name || "—"}
                            {sub.user?.student_id ? (
                              <span className="ml-1.5 font-mono text-[var(--ink-muted)]">
                                ({sub.user.student_id})
                              </span>
                            ) : null}
                          </td>
                        ) : null}
                        <td className="px-3 py-3.5 align-middle text-center whitespace-nowrap">
                          <Badge tone={statusMeta.tone}>
                            {statusMeta.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-3.5 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                          {sub.passed_count}/{sub.total_count}
                        </td>
                        <td className="px-3 py-3.5 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                          {sub.total_score}
                        </td>
                        <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                          {formatDateTime(sub.submitted_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              meta={meta}
              loading={loading}
              onPageChange={(page) => void fetchSubmissions({ page })}
            />
          </>
        )}
      </Panel>
    </div>
  );
}
