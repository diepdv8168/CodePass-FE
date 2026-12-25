"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  FileCheck2,
  Play,
  ShieldCheck,
} from "lucide-react";
import { SubmissionAnalytics } from "@/components/analytics/submission-analytics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import {
  formatAssignmentStatus,
  formatCourseStatus,
  formatDateTime,
  formatSubmissionStatus,
} from "@/lib/format";
import { assignmentService, courseService, submissionService } from "@/services";
import type { Assignment } from "@/types/assignment";
import type { Course } from "@/types/course";
import type { Submission } from "@/types/submission";

export default function DashboardPage() {
  const router = useRouter();
  const { user, hasRole } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [allAssignments, setAllAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<Submission[]>([]);
  const [counts, setCounts] = useState({
    courses: 0,
    assignments: 0,
    submissions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isStaff = hasRole("lecturer", "admin");

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      try {
        const [coursesRes, assignmentsRes, submissionsRes] = await Promise.all([
          courseService.list({ per_page: 100 }),
          assignmentService.list({ per_page: 100 }),
          submissionService.list({ per_page: isStaff ? 6 : 100 }),
        ]);
        if (!active) return;
        setCourses(coursesRes.items.slice(0, 5));
        setAssignments(assignmentsRes.items.slice(0, 5));
        setAllCourses(coursesRes.items);
        setAllAssignments(assignmentsRes.items);
        setSubmissions(submissionsRes.items.slice(0, 6));
        setAllSubmissions(submissionsRes.items);
        setCounts({
          courses: coursesRes.meta.total,
          assignments: assignmentsRes.meta.total,
          submissions: submissionsRes.meta.total,
        });
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu tổng quan từ backend."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadOverview();
    return () => {
      active = false;
    };
  }, [isStaff]);

  const studentInsights = useMemo(() => {
    const progressMap = new Map<
      number,
      { bestScore: number; accepted: boolean; attempts: number }
    >();

    for (const sub of allSubmissions) {
      const prev = progressMap.get(sub.assignment_id);
      const isAc = sub.overall_status === "accepted";
      if (!prev) {
        progressMap.set(sub.assignment_id, {
          bestScore: sub.total_score,
          accepted: isAc,
          attempts: 1,
        });
      } else {
        progressMap.set(sub.assignment_id, {
          bestScore: Math.max(prev.bestScore, sub.total_score),
          accepted: prev.accepted || isAc,
          attempts: prev.attempts + 1,
        });
      }
    }

    const courseLookup = new Map<number, Course>();
    allCourses.forEach((c) => courseLookup.set(c.id, c));

    const openList = allAssignments
      .filter((a) => a.is_open)
      .sort((a, b) => {
        const aSolved = progressMap.get(a.id)?.accepted ? 1 : 0;
        const bSolved = progressMap.get(b.id)?.accepted ? 1 : 0;
        if (aSolved !== bSolved) return aSolved - bSolved;
        return (a.end_time || "").localeCompare(b.end_time || "");
      });

    const solvedCount = allAssignments.filter(
      (a) => progressMap.get(a.id)?.accepted
    ).length;

    const openCountByCourse = new Map<number, number>();
    for (const a of allAssignments) {
      if (a.is_open && a.course_id) {
        openCountByCourse.set(
          a.course_id,
          (openCountByCourse.get(a.course_id) ?? 0) + 1
        );
      }
    }

    const nextAssignment =
      openList.find((a) => !progressMap.get(a.id)?.accepted) ??
      openList[0] ??
      allAssignments[0] ??
      null;

    return {
      progressMap,
      courseLookup,
      openList,
      solvedCount,
      openCountByCourse,
      nextAssignment,
    };
  }, [allAssignments, allCourses, allSubmissions]);

  if (!isStaff) {
    const totalAssignments = allAssignments.length;
    const progressPct =
      totalAssignments > 0
        ? Math.round((studentInsights.solvedCount / totalAssignments) * 100)
        : 0;

    return (
      <div className="space-y-8">
        {error ? <AlertBanner tone="danger" message={error} /> : null}

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 sm:p-7 shadow-[var(--shadow-raised)]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-tint)] px-2.5 py-0.5 text-[var(--accent-solid)]">
                  Không gian học tập
                </span>
                {user?.student_id ? (
                  <span className="font-mono text-[var(--ink-muted)]">
                    MSSV {user.student_id}
                  </span>
                ) : null}
              </div>

              <div>
                <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[26px]">
                  Chào {user?.name}
                </h1>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {studentInsights.openList.length > 0
                    ? `Bạn đang có ${studentInsights.openList.length} bài tập đang mở từ ${allCourses.length} lớp học phần.`
                    : "Theo dõi tiến độ làm bài, mở lớp học phần và xem lại mã nguồn đã chấm."}
                </p>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                  <span>
                    Tiến độ hoàn thành{" "}
                    <strong className="font-semibold text-[var(--ink-primary)] tabular-nums">
                      {studentInsights.solvedCount}/{totalAssignments} bài tập
                    </strong>
                  </span>
                  <span className="font-mono font-semibold text-[var(--accent-solid)] tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-sunken)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-solid)] transition-[width] duration-300 [transition-timing-function:var(--ease-out)]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/courses">
                <Button variant="secondary" size="md">
                  Tham gia lớp mới
                </Button>
              </Link>
              <Link
                href={
                  studentInsights.nextAssignment
                    ? `/assignments/${studentInsights.nextAssignment.id}`
                    : "/assignments"
                }
              >
                <Button size="md">
                  <Play className="h-3.5 w-3.5" strokeWidth={2} />
                  {studentInsights.nextAssignment
                    ? "Làm bài tiếp theo"
                    : "Mở kho bài tập"}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Bài tập đang mở
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Ưu tiên các bài chưa đạt hoặc sắp đến hạn nộp.
              </p>
            </div>
            <Link
              href="/assignments"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-solid)] hover:underline"
            >
              <span>Xem theo từng lớp</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : studentInsights.openList.length === 0 ? (
            <div className="surface-raised rounded-xl p-6">
              <EmptyState
                icon={<Code2 className="h-5 w-5" strokeWidth={1.75} />}
                title="Hiện chưa có bài tập nào đang mở"
                description="Khi giảng viên phát hành bài tập mới trong lớp của bạn, bài sẽ xuất hiện ở đây."
                action={
                  <Link href="/assignments">
                    <Button size="sm" variant="secondary">
                      Xem toàn bộ bài tập
                    </Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {studentInsights.openList.slice(0, 6).map((item) => {
                const course =
                  item.course ??
                  (item.course_id
                    ? studentInsights.courseLookup.get(item.course_id)
                    : undefined);
                const prog = studentInsights.progressMap.get(item.id);
                const isAccepted = prog?.accepted ?? false;
                const hasTried = (prog?.attempts ?? 0) > 0;

                return (
                  <Link
                    key={item.id}
                    href={`/assignments/${item.id}`}
                    className="card-interactive group flex items-center justify-between gap-4 rounded-xl p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={
                          isAccepted
                            ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                            : hasTried
                              ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                              : "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-tint)] text-[var(--accent-solid)]"
                        }
                      >
                        {isAccepted ? (
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.9} />
                        ) : hasTried ? (
                          <Clock className="h-4 w-4" strokeWidth={1.9} />
                        ) : (
                          <Code2 className="h-4 w-4" strokeWidth={1.9} />
                        )}
                      </span>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                          {course ? (
                            <span className="font-mono font-medium text-[var(--accent-solid)]">
                              {course.code}
                            </span>
                          ) : null}
                          {item.language_name ? (
                            <>
                              <span>·</span>
                              <span>{item.language_name}</span>
                            </>
                          ) : null}
                        </div>
                        <p className="truncate text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)] transition-colors">
                          {item.title}
                        </p>
                        <p className="text-xs tabular-nums text-[var(--ink-secondary)]">
                          Hạn nộp: {formatDateTime(item.end_time)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      {isAccepted ? (
                        <Badge tone="success">
                          Đã đạt · {prog?.bestScore ?? item.max_score ?? 100}đ
                        </Badge>
                      ) : hasTried ? (
                        <Badge tone="warning">
                          {prog?.bestScore ?? 0}/{item.max_score ?? 100}đ
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Chưa làm</Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-solid)] transition-colors">
                        {isAccepted ? "Xem lại" : "Làm bài"}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Lớp học của tôi
              </h2>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-solid)] hover:underline"
              >
                <span>Tất cả lớp ({allCourses.length})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            ) : allCourses.length === 0 ? (
              <div className="surface-raised rounded-xl p-6">
                <EmptyState
                  icon={<BookOpen className="h-5 w-5" strokeWidth={1.75} />}
                  title="Bạn chưa tham gia lớp nào"
                  description="Nhập mã mời từ giảng viên để ghi danh vào lớp học phần."
                  action={
                    <Link href="/courses">
                      <Button size="sm">Nhập mã mời</Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {allCourses.slice(0, 4).map((course) => {
                  const openInCourse =
                    studentInsights.openCountByCourse.get(course.id) ?? 0;
                  return (
                    <Link
                      key={course.id}
                      href={`/courses/${course.id}`}
                      className="card-interactive group flex flex-col justify-between gap-3 rounded-xl p-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[var(--accent-tint)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-solid)]">
                            {course.code}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {course.semester}
                          </span>
                        </div>
                        <p className="line-clamp-1 text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)] transition-colors">
                          {course.name}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                        <span>
                          {openInCourse > 0
                            ? `${openInCourse} bài đang mở`
                            : course.lecturer?.name || "Đã cập nhật"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-solid)]">
                          Vào lớp
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Lần nộp gần đây
              </h2>
              <Link
                href="/submissions"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-solid)] hover:underline"
              >
                <span>Lịch sử làm bài</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="surface-raised rounded-xl overflow-hidden">
              {loading ? (
                <div className="space-y-3 p-4">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              ) : submissions.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={<FileCheck2 className="h-5 w-5" strokeWidth={1.75} />}
                    title="Chưa có lượt nộp bài"
                    description="Bắt đầu làm một bài tập để xem kết quả chấm Judge0 tại đây."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {submissions.map((sub) => {
                    const statusMeta = formatSubmissionStatus(sub.overall_status);
                    return (
                      <Link
                        key={sub.id}
                        href={`/submissions/${sub.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--surface-sunken)]/55 transition-colors"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                            {sub.assignment?.title || "Bài tập lập trình"}
                          </p>
                          <p className="text-[11px] tabular-nums text-[var(--ink-muted)]">
                            {sub.passed_count}/{sub.total_count} test ·{" "}
                            {formatDateTime(sub.submitted_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink-primary)]">
                            {sub.total_score}đ
                          </span>
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Xin chào, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {hasRole("student")
              ? "Theo dõi lớp học phần, bài tập đang mở và kết quả chấm điểm gần đây."
              : "Tổng quan lớp học phần, bài tập lập trình và bài nộp mới nhất."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasRole("admin") ? (
            <Link href="/admin">
              <Button variant="secondary" size="md">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                Quản trị hệ thống
              </Button>
            </Link>
          ) : (
            <Link href="/courses">
              <Button variant="secondary" size="md">
                {hasRole("student") ? "Tham gia khóa học" : "Quản lý khóa học"}
              </Button>
            </Link>
          )}
          <Link href="/assignments">
            <Button size="md">Mở danh sách bài tập</Button>
          </Link>
        </div>
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}

      <Panel>
        <div className="grid divide-y divide-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Khóa học</span>
              <BookOpen
                className="h-4 w-4 text-[var(--ink-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-14" />
            ) : (
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {counts.courses}
              </p>
            )}
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Bài tập</span>
              <Code2
                className="h-4 w-4 text-[var(--ink-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-14" />
            ) : (
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {counts.assignments}
              </p>
            )}
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Lượt nộp bài</span>
              <FileCheck2
                className="h-4 w-4 text-[var(--ink-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-14" />
            ) : (
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {counts.submissions}
              </p>
            )}
          </div>
        </div>
      </Panel>

      {isStaff ? (
        <SubmissionAnalytics
          title="Đánh giá tình hình làm bài của sinh viên"
          description="Thống kê tỷ lệ đạt, phổ điểm và mức độ hoàn thành từng bài tập trong các lớp bạn phụ trách."
          courses={allCourses}
          assignments={allAssignments}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Khóa học gần đây"
            actions={
              <Link
                href="/courses"
                className="text-xs font-medium text-[var(--accent-solid)] hover:underline"
              >
                Xem tất cả
              </Link>
            }
          />
          <div className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : courses.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Chưa có khóa học nào"
                  description={
                    hasRole("student")
                      ? "Nhập mã mời từ giảng viên để ghi danh vào lớp học phần."
                      : "Tạo khóa học mới để giao bài tập và quản lý sinh viên."
                  }
                  action={
                    <Link href="/courses">
                      <Button size="sm">Đi tới Khóa học</Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--surface-sunken)]/55 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                      {course.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      <span className="font-mono font-medium">{course.code}</span>{" "}
                      · {course.semester}
                    </p>
                  </div>
                  {(() => {
                    const st = formatCourseStatus(course.status);
                    return (
                      <Badge tone={st.tone} className="shrink-0">
                        {st.label}
                      </Badge>
                    );
                  })()}
                </Link>
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Bài tập đang triển khai"
            actions={
              <Link
                href="/assignments"
                className="text-xs font-medium text-[var(--accent-solid)] hover:underline"
              >
                Xem tất cả
              </Link>
            }
          />
          <div className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : assignments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Chưa có bài tập nào"
                  description="Bài tập trong các lớp bạn tham gia hoặc quản lý sẽ xuất hiện tại đây."
                />
              </div>
            ) : (
              assignments.map((assignment) => (
                <Link
                  key={assignment.id}
                  href={`/assignments/${assignment.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--surface-sunken)]/55 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                      {assignment.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      {assignment.language_name || "—"} · Hạn:{" "}
                      <span className="tabular-nums">
                        {formatDateTime(assignment.end_time)}
                      </span>
                    </p>
                  </div>
                  {(() => {
                    const st = formatAssignmentStatus(assignment);
                    return (
                      <Badge tone={st.tone} className="shrink-0">
                        {st.label}
                      </Badge>
                    );
                  })()}
                </Link>
              ))
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Lịch sử nộp bài gần đây"
          actions={
            <Link
              href="/submissions"
              className="text-xs font-medium text-[var(--accent-solid)] hover:underline"
            >
              Xem toàn bộ
            </Link>
          }
        />
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Chưa có lượt nộp bài nào"
              description="Khi có mã nguồn nộp lên Judge0, trạng thái và điểm số sẽ hiển thị tại đây."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-5 py-3">Bài tập</th>
                  <th className="w-40 px-5 py-3 text-center">Kết quả</th>
                  <th className="w-24 px-5 py-3 text-right">Test đạt</th>
                  <th className="w-24 px-5 py-3 text-right">Điểm</th>
                  <th className="w-44 px-5 py-3 text-right">Thời gian nộp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {submissions.map((sub) => {
                  const statusMeta = formatSubmissionStatus(sub.overall_status);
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
                      <td className="px-5 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                        {sub.assignment?.title || "Bài tập lập trình"}
                      </td>
                      <td className="px-5 py-3 align-middle text-center whitespace-nowrap">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                        {sub.passed_count}/{sub.total_count}
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                        {sub.total_score}
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                        {formatDateTime(sub.submitted_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
