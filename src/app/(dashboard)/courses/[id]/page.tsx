"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  FileCheck2,
  KeyRound,
  Plus,
  Search,
  Trash2,
  Trophy,
  UserMinus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, PanelHeader, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import {
  formatAssignmentStatus,
  formatCourseStatus,
  formatDateTime,
  formatSubmissionStatus,
  SEMESTER_OPTIONS,
  toApiDateTime,
} from "@/lib/format";
import { adminService } from "@/services/admin.service";
import { courseService } from "@/services/course.service";
import { submissionService } from "@/services/submission.service";
import { ApiRequestError, type PaginationMeta } from "@/types/api";
import type { User } from "@/types/auth";
import type {
  Course,
  CourseInvitation,
  CourseLeaderboardResponse,
} from "@/types/course";
import type { Submission } from "@/types/submission";

type CourseTab =
  | "assignments"
  | "submissions"
  | "leaderboard"
  | "students"
  | "invitations"
  | "settings";

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");
  const isAdmin = hasRole("admin");

  const [activeTab, setActiveTab] = useState<CourseTab>("assignments");
  const [course, setCourse] = useState<Course | null>(null);
  const [lecturers, setLecturers] = useState<User[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [invitations, setInvitations] = useState<CourseInvitation[]>([]);
  const [courseSubmissions, setCourseSubmissions] = useState<Submission[]>([]);
  const [subMeta, setSubMeta] = useState<PaginationMeta>({
    current_page: 1,
    per_page: 12,
    total: 0,
    total_pages: 1,
  });
  const [subAssignmentFilter, setSubAssignmentFilter] = useState("");
  const [subStatusFilter, setSubStatusFilter] = useState("");
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [leaderboard, setLeaderboard] =
    useState<CourseLeaderboardResponse | null>(null);

  // Leaderboard filters
  const [lbQuery, setLbQuery] = useState("");
  const [lbMaxRank, setLbMaxRank] = useState("");
  const [lbMinScore, setLbMinScore] = useState("");

  // Invitation generator options
  const [invMaxUses, setInvMaxUses] = useState("");
  const [invExpiresAt, setInvExpiresAt] = useState("");

  // Course edit settings form
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editSemester, setEditSemester] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editDescription, setEditDescription] = useState("");
  const [editLecturerId, setEditLecturerId] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingLb, setLoadingLb] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [courseData, studentsRes, lbRes] = await Promise.all([
          courseService.get(params.id),
          courseService.students(params.id, { per_page: 50 }),
          courseService.leaderboard(params.id).catch(() => null),
        ]);
        if (!active) return;
        setCourse(courseData);
        setEditName(courseData.name);
        setEditCode(courseData.code);
        setEditSemester(courseData.semester);
        setEditStatus(courseData.status);
        setEditDescription(courseData.description ?? "");
        setEditLecturerId(
          String(courseData.lecturer?.id ?? courseData.user_id ?? "")
        );
        setStudents(studentsRes.items);
        if (lbRes) setLeaderboard(lbRes);

        if (isStaff) {
          const [invRes, subsRes, lecRes] = await Promise.all([
            courseService.invitations(params.id, { per_page: 30 }),
            submissionService
              .list({ course_id: Number(params.id), page: 1, per_page: 12 })
              .catch(() => null),
            isAdmin
              ? adminService
                  .listUsers({ role: "lecturer", per_page: 100 })
                  .catch(() => null)
              : Promise.resolve(null),
          ]);
          if (active) {
            setInvitations(invRes.items);
            if (subsRes) {
              setCourseSubmissions(subsRes.items);
              setSubMeta(subsRes.meta);
            }
            if (lecRes) {
              setLecturers(
                lecRes.items.filter((u) => !u.locked_at && u.is_active !== false)
              );
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải thông tin khóa học."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [params.id, isStaff, isAdmin]);

  const loadCourseSubmissions = async (opts?: {
    page?: number;
    assignmentId?: string;
    status?: string;
  }) => {
    setLoadingSubs(true);
    setError(null);
    try {
      const res = await submissionService.list({
        course_id: Number(params.id),
        assignment_id:
          (opts?.assignmentId ?? subAssignmentFilter)
            ? Number(opts?.assignmentId ?? subAssignmentFilter)
            : undefined,
        status: (opts?.status ?? subStatusFilter) || undefined,
        page: opts?.page ?? 1,
        per_page: 12,
      });
      setCourseSubmissions(res.items);
      setSubMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tải danh sách bài nộp của lớp."
      );
    } finally {
      setLoadingSubs(false);
    }
  };

  const handleSearchLeaderboard = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingLb(true);
    setError(null);
    try {
      const lb = await courseService.leaderboard(params.id, {
        q: lbQuery.trim() || undefined,
        max_rank: lbMaxRank ? Number(lbMaxRank) : undefined,
        min_score: lbMinScore ? Number(lbMinScore) : undefined,
      });
      setLeaderboard(lb);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể lọc bảng xếp hạng."
      );
    } finally {
      setLoadingLb(false);
    }
  };

  const handleGenerateInvite = async (e: FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const created = await courseService.generateInvitation(params.id, {
        max_uses: invMaxUses ? Number(invMaxUses) : null,
        expires_at: invExpiresAt ? toApiDateTime(invExpiresAt) : null,
      });
      setNotice(created.message);
      setInvMaxUses("");
      setInvExpiresAt("");
      const invRes = await courseService.invitations(params.id, {
        per_page: 30,
      });
      setInvitations(invRes.items);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tạo mã mời mới."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDeactivateInvite = async (invitationId: number) => {
    setError(null);
    setNotice(null);
    try {
      const res = await courseService.deactivateInvitation(
        params.id,
        invitationId
      );
      setNotice(res.message);
      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? res.invitation : inv))
      );
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể vô hiệu hóa mã mời."
      );
    }
  };

  const handleRemoveStudent = async (userId: number) => {
    setError(null);
    setNotice(null);
    try {
      const res = await courseService.removeStudent(params.id, userId);
      setNotice(res.message);
      setStudents((prev) => prev.filter((s) => s.id !== userId));
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể gỡ sinh viên khỏi lớp."
      );
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    setNotice(null);
    try {
      const res = await courseService.update(params.id, {
        name: editName.trim(),
        code: editCode.trim(),
        semester: editSemester.trim(),
        status: editStatus,
        description: editDescription.trim() || null,
        ...(isAdmin && editLecturerId
          ? { lecturer_id: Number(editLecturerId) }
          : {}),
      });
      setCourse((prev) => (prev ? { ...prev, ...res.course } : res.course));
      setNotice(res.message);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật thông tin khóa học."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    if (
      !window.confirm(
        `Chuyển khóa học "${course.name}" vào thùng rác? Bạn có thể khôi phục lại sau.`
      )
    ) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      await courseService.remove(course.id);
      router.replace("/courses");
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể xóa khóa học."
      );
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-96" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="space-y-4">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Danh sách khóa học
        </Link>
        <AlertBanner tone="danger" message={error} />
      </div>
    );
  }

  const tabOptions: Array<{ value: CourseTab; label: string; count?: number }> =
    [
      {
        value: "assignments",
        label: "Bài tập",
        count: course?.assignments?.length ?? 0,
      },
      ...(isStaff
        ? [
            {
              value: "submissions" as const,
              label: "Bài nộp",
              count: subMeta.total,
            },
          ]
        : []),
      {
        value: "leaderboard",
        label: "Bảng xếp hạng",
        count: leaderboard?.course.total_ranked_students,
      },
      { value: "students", label: "Sinh viên", count: students.length },
      ...(isStaff
        ? [
            {
              value: "invitations" as const,
              label: "Mã mời",
              count: invitations.length,
            },
            { value: "settings" as const, label: "Cài đặt" },
          ]
        : []),
    ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Danh sách khóa học
        </Link>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                {course?.name}
              </h1>
              <Badge tone="accent" className="font-mono">
                {course?.code}
              </Badge>
              {(() => {
                const st = formatCourseStatus(course?.status);
                return <Badge tone={st.tone}>{st.label}</Badge>;
              })()}
            </div>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Học kỳ <span className="font-mono">{course?.semester}</span>
              {course?.lecturer?.name
                ? ` · Giảng viên: ${course.lecturer.name}`
                : ""}
            </p>
            {course?.description ? (
              <p className="mt-2 max-w-[68ch] text-sm text-[var(--ink-secondary)]">
                {course.description}
              </p>
            ) : null}
          </div>

          {isStaff && course ? (
            <Link href={`/assignments?create=1&course_id=${course.id}`}>
              <Button size="md">
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                Tạo bài tập cho lớp
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}
      {notice ? <AlertBanner tone="success" message={notice} /> : null}

      <SegmentedTabs
        options={tabOptions}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "assignments" ? (
        <Panel>
          <PanelHeader
            title="Bài tập trong khóa học"
            description="Chọn bài tập để mở không gian lập trình, nộp bài hoặc quản lý test case."
          />
          {!course?.assignments || course.assignments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Chưa có bài tập nào"
                description="Khóa học này hiện chưa có bài tập được phát hành."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {course.assignments.map((item) => (
                <Link
                  key={item.id}
                  href={`/assignments/${item.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[var(--surface-sunken)]/55 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      {item.language_name || "—"} · Điểm tối đa:{" "}
                      <span className="font-mono tabular-nums">
                        {item.max_score ?? 100}
                      </span>{" "}
                      · Hạn:{" "}
                      <span className="tabular-nums">
                        {formatDateTime(item.end_time)}
                      </span>
                    </p>
                  </div>
                  {(() => {
                    const st = formatAssignmentStatus(item);
                    return (
                      <Badge tone={st.tone} className="shrink-0">
                        {st.label}
                      </Badge>
                    );
                  })()}
                </Link>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === "submissions" && isStaff ? (
        <Panel>
          <PanelHeader
            title="Bài nộp trong lớp học"
            description="Theo dõi các bài nộp của sinh viên thuộc các bài tập trong khóa học này."
          />
          <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:flex-row sm:items-center">
            <Select
              value={subAssignmentFilter}
              onChange={(e) => {
                const next = e.target.value;
                setSubAssignmentFilter(next);
                void loadCourseSubmissions({ page: 1, assignmentId: next });
              }}
              className="sm:w-64"
            >
              <option value="">Tất cả bài tập trong lớp</option>
              {(course?.assignments ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </Select>

            <Select
              value={subStatusFilter}
              onChange={(e) => {
                const next = e.target.value;
                setSubStatusFilter(next);
                void loadCourseSubmissions({ page: 1, status: next });
              }}
              className="sm:w-48"
            >
              <option value="">Mọi kết quả</option>
              <option value="accepted">Đạt (AC)</option>
              <option value="partial">Đạt một phần</option>
              <option value="wrong_answer">Sai kết quả (WA)</option>
              <option value="error">Lỗi chấm</option>
              <option value="running">Đang chấm</option>
              <option value="pending">Đang chờ</option>
            </Select>
          </div>

          {loadingSubs ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : courseSubmissions.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<FileCheck2 className="h-5 w-5" strokeWidth={1.75} />}
                title="Chưa có bài nộp nào"
                description="Không tìm thấy lượt nộp phù hợp với bộ lọc trong lớp học này."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                    <tr>
                      <th className="w-44 px-4 py-3">Sinh viên</th>
                      <th className="px-3 py-3">Bài tập</th>
                      <th className="w-36 px-3 py-3 text-center">Trạng thái</th>
                      <th className="w-20 px-3 py-3 text-right">Test đạt</th>
                      <th className="w-16 px-3 py-3 text-right">Điểm</th>
                      <th className="w-36 px-4 py-3 text-right">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {courseSubmissions.map((sub) => {
                      const meta = formatSubmissionStatus(sub.overall_status);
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
                          className="cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors"
                        >
                          <td className="px-4 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                            {sub.user?.name || "Sinh viên"}
                            {sub.user?.student_id ? (
                              <span className="ml-1.5 font-mono text-xs text-[var(--ink-muted)]">
                                ({sub.user.student_id})
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 align-middle truncate text-xs text-[var(--ink-primary)]">
                            {sub.assignment?.title || "Bài tập"}
                          </td>
                          <td className="px-3 py-3 align-middle text-center whitespace-nowrap">
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </td>
                          <td className="px-3 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                            {sub.passed_count}/{sub.total_count}
                          </td>
                          <td className="px-3 py-3 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                            {sub.total_score}
                          </td>
                          <td className="px-4 py-3 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                            {formatDateTime(sub.submitted_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                meta={subMeta}
                loading={loadingSubs}
                onPageChange={(page) => void loadCourseSubmissions({ page })}
              />
            </>
          )}
        </Panel>
      ) : null}

      {activeTab === "leaderboard" ? (
        <Panel>
          <PanelHeader
            title="Bảng xếp hạng khóa học"
            description={
              leaderboard
                ? `Tổng hợp điểm cao nhất của ${leaderboard.course.assignments_count} bài tập (tối đa ${leaderboard.course.max_total_score} điểm).`
                : "Xếp hạng sinh viên theo tổng điểm đạt được."
            }
          />
          <div className="border-b border-[var(--border-subtle)] px-5 py-3">
            <form
              onSubmit={handleSearchLeaderboard}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
                <Input
                  value={lbQuery}
                  onChange={(e) => setLbQuery(e.target.value)}
                  placeholder="Tên / MSSV..."
                  className="pl-9"
                />
              </div>
              <Input
                type="number"
                min={1}
                value={lbMaxRank}
                onChange={(e) => setLbMaxRank(e.target.value)}
                placeholder="Top N"
                className="sm:w-32 font-mono tabular-nums"
              />
              <Input
                type="number"
                min={0}
                value={lbMinScore}
                onChange={(e) => setLbMinScore(e.target.value)}
                placeholder="Điểm >="
                className="sm:w-32 font-mono tabular-nums"
              />
              <Button type="submit" variant="secondary" loading={loadingLb}>
                Lọc
              </Button>
            </form>
          </div>

          {!leaderboard || leaderboard.leaderboard.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Trophy className="h-5 w-5" strokeWidth={1.75} />}
                title="Chưa có dữ liệu xếp hạng"
                description="Bảng xếp hạng sẽ tự động cập nhật khi sinh viên nộp bài và được chấm điểm."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="w-20 px-5 py-3">Hạng</th>
                    <th className="px-5 py-3">Sinh viên</th>
                    <th className="w-32 px-5 py-3">MSSV</th>
                    <th className="w-28 px-5 py-3 text-right">Bài đã làm</th>
                    <th className="w-24 px-5 py-3 text-right">Lượt nộp</th>
                    <th className="w-28 px-5 py-3 text-right">Tổng điểm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {leaderboard.leaderboard.map((row) => (
                    <tr
                      key={row.user_id}
                      className="hover:bg-[var(--surface-sunken)]/45 transition-colors"
                    >
                      <td className="px-5 py-3 align-middle whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                        <Badge
                          tone={
                            row.rank === 1
                              ? "warning"
                              : row.rank <= 3
                                ? "accent"
                                : "neutral"
                          }
                        >
                          #{row.rank}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                        {row.user?.name || "Sinh viên"}
                      </td>
                      <td className="px-5 py-3 align-middle whitespace-nowrap font-mono text-xs text-[var(--ink-secondary)]">
                        {row.user?.student_id || "—"}
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                        {row.assignments_completed}/
                        {leaderboard.course.assignments_count}
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                        {row.total_submissions}
                      </td>
                      <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                        {row.total_score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === "students" ? (
        <Panel>
          <PanelHeader
            title="Danh sách sinh viên"
            description={`${students.length} sinh viên đang ghi danh trong lớp`}
          />
          {students.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="Chưa có sinh viên ghi danh"
                description="Cấp mã mời cho sinh viên để tham gia khóa học."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {students.map((sv) => (
                <div
                  key={sv.id}
                  className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--ink-primary)]">
                      {sv.name}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-secondary)]">
                      {sv.email}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-[var(--ink-secondary)]">
                      {sv.student_id || "—"}
                    </span>
                    {isStaff ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveStudent(sv.id)}
                        aria-label={`Gỡ ${sv.name} khỏi khóa học`}
                      >
                        <UserMinus className="h-3.5 w-3.5 text-[var(--status-danger-fg)]" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === "invitations" && isStaff ? (
        <Panel>
          <PanelHeader
            title="Mã mời tham gia lớp"
            description="Có thể giới hạn số lượt dùng tối đa và thời hạn hết hiệu lực."
          />
          <form
            onSubmit={handleGenerateInvite}
            className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/40 px-5 py-4 sm:flex-row sm:items-end"
          >
            <div className="sm:w-44">
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Số lượt tối đa (tùy chọn)
              </label>
              <Input
                type="number"
                min={1}
                value={invMaxUses}
                onChange={(e) => setInvMaxUses(e.target.value)}
                placeholder="Không giới hạn"
                className="mt-1 font-mono tabular-nums"
              />
            </div>
            <div className="sm:w-56">
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Hết hạn vào (tùy chọn)
              </label>
              <Input
                type="datetime-local"
                value={invExpiresAt}
                onChange={(e) => setInvExpiresAt(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button type="submit" loading={generating}>
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Phát hành mã mời
            </Button>
          </form>

          {invitations.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<KeyRound className="h-5 w-5" strokeWidth={1.75} />}
                title="Chưa có mã mời nào"
                description="Điền tùy chọn (nếu cần) rồi nhấn Phát hành mã mời."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold tracking-wider text-[var(--ink-primary)]">
                      {inv.code}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Đã dùng:{" "}
                      <span className="font-mono tabular-nums">
                        {inv.uses_count}
                        {inv.max_uses ? `/${inv.max_uses}` : ""}
                      </span>
                      {inv.expires_at
                        ? ` · Hết hạn: ${formatDateTime(inv.expires_at)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={inv.is_valid ? "success" : "neutral"}>
                      {inv.is_valid ? "Còn hiệu lực" : "Đã khóa / Hết hạn"}
                    </Badge>
                    {inv.is_active ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDeactivateInvite(inv.id)}
                      >
                        Vô hiệu hóa
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === "settings" && isStaff ? (
        <Panel>
          <PanelHeader
            title="Cài đặt khóa học"
            description="Cập nhật thông tin lớp học phần hoặc chuyển vào thùng rác."
          />
          <form onSubmit={handleSaveSettings} className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Tên khóa học
                </label>
                <Input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Mã khóa học
                </label>
                <Input
                  required
                  maxLength={20}
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="mt-1.5 font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              <div className={isAdmin ? "sm:col-span-4" : "sm:col-span-6"}>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Học kỳ
                </label>
                <Select
                  required
                  value={editSemester}
                  onChange={(e) => setEditSemester(e.target.value)}
                  className="mt-1.5"
                >
                  {editSemester &&
                  !SEMESTER_OPTIONS.some((o) => o.value === editSemester) ? (
                    <option value={editSemester}>{editSemester}</option>
                  ) : null}
                  {SEMESTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className={isAdmin ? "sm:col-span-3" : "sm:col-span-6"}>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Trạng thái
                </label>
                <Select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1.5"
                >
                  <option value="active">Đang mở</option>
                  <option value="archived">Lưu trữ</option>
                </Select>
              </div>
              {isAdmin ? (
                <div className="sm:col-span-5">
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Giảng viên phụ trách
                  </label>
                  <Select
                    value={editLecturerId}
                    onChange={(e) => setEditLecturerId(e.target.value)}
                    className="mt-1.5"
                  >
                    <option value="">Giữ nguyên giảng viên hiện tại</option>
                    {lecturers.map((lec) => (
                      <option key={lec.id} value={lec.id}>
                        {lec.name} ({lec.email})
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Mô tả
              </label>
              <Textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <Button
                type="button"
                variant="danger"
                loading={deleting}
                onClick={handleDeleteCourse}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                Chuyển vào thùng rác
              </Button>
              <Button type="submit" loading={savingSettings}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}
    </div>
  );
}
