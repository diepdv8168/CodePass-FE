"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  Lock,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Unlock,
  Users,
} from "lucide-react";
import { SubmissionAnalytics } from "@/components/analytics/submission-analytics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, PanelHeader, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import { adminService } from "@/services/admin.service";
import { assignmentService } from "@/services/assignment.service";
import { courseService } from "@/services/course.service";
import { submissionService } from "@/services/submission.service";
import type {
  AdminStats,
  DailyReportResponse,
  Judge0MonitorReport,
  Judge0Settings,
} from "@/types/admin";
import { ApiRequestError, type PaginationMeta } from "@/types/api";
import type { Assignment } from "@/types/assignment";
import type { RoleName, User } from "@/types/auth";
import type { Course } from "@/types/course";
import type { Judge0Status } from "@/types/submission";

type AdminTab = "overview" | "users" | "judge0";

export default function AdminPage() {
  const { user: currentUser, hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [daily, setDaily] = useState<DailyReportResponse | null>(null);
  const [days, setDays] = useState(14);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [usersMeta, setUsersMeta] = useState<PaginationMeta>({
    current_page: 1,
    per_page: 12,
    total: 0,
    total_pages: 1,
  });
  const [userQuery, setUserQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleName | "">("");
  const [activeFilter, setActiveFilter] = useState<"" | "1" | "0">("");
  const [monitor, setMonitor] = useState<Judge0MonitorReport | null>(null);
  const [judge0Settings, setJudge0Settings] = useState<Judge0Settings | null>(
    null
  );
  const [judge0Statuses, setJudge0Statuses] = useState<Judge0Status[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [refreshingMonitor, setRefreshingMonitor] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    let active = true;
    async function loadAdminData() {
      try {
        const [
          statsRes,
          dailyRes,
          usersRes,
          coursesRes,
          assignmentsRes,
          monitorRes,
          configRes,
          statusesRes,
        ] = await Promise.all([
          adminService.stats(),
          adminService.dailyStats({ days: 14 }),
          adminService.listUsers({ page: 1, per_page: 12 }),
          courseService.list({ per_page: 100 }).catch(() => null),
          assignmentService.list({ per_page: 100 }).catch(() => null),
          adminService.judge0Monitor().catch(() => null),
          adminService.getJudge0Config().catch(() => null),
          submissionService.statuses().catch(() => []),
        ]);
        if (!active) return;
        setStats(statsRes);
        setDaily(dailyRes);
        setUsers(usersRes.items);
        setUsersMeta(usersRes.meta);
        if (coursesRes) setCourses(coursesRes.items);
        if (assignmentsRes) setAssignments(assignmentsRes.items);
        if (monitorRes) setMonitor(monitorRes);
        if (configRes) setJudge0Settings(configRes.settings);
        setJudge0Statuses(statusesRes);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải dữ liệu quản trị."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAdminData();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <Panel className="p-6">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.75} />}
          title="Khu vực chỉ dành cho Quản trị viên"
          description="Tài khoản hiện tại không có quyền truy cập trang quản trị hệ thống."
        />
      </Panel>
    );
  }

  const handleChangeDays = async (nextDays: number) => {
    setDays(nextDays);
    setLoadingChart(true);
    setError(null);
    try {
      const res = await adminService.dailyStats({ days: nextDays });
      setDaily(res);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tải báo cáo theo ngày."
      );
    } finally {
      setLoadingChart(false);
    }
  };

  const fetchUsers = async (page = 1) => {
    setLoadingUsers(true);
    setError(null);
    try {
      const res = await adminService.listUsers({
        q: userQuery.trim() || undefined,
        role: roleFilter || undefined,
        is_active:
          activeFilter === "" ? undefined : activeFilter === "1",
        page,
        per_page: 12,
      });
      setUsers(res.items);
      setUsersMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tìm kiếm người dùng."
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleFilterUsers = async (e: FormEvent) => {
    e.preventDefault();
    await fetchUsers(1);
  };

  const handleRoleChange = async (userId: number, role: RoleName) => {
    setBusyUserId(userId);
    setError(null);
    setNotice(null);
    try {
      const res = await adminService.updateUserRole(userId, role);
      setNotice(res.message);
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật vai trò."
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleLock = async (target: User) => {
    setBusyUserId(target.id);
    setError(null);
    setNotice(null);
    try {
      const res = target.is_active
        ? await adminService.lockUser(target.id)
        : await adminService.unlockUser(target.id);
      setNotice(res.message);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể thay đổi trạng thái khóa tài khoản."
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRefreshMonitor = async () => {
    setRefreshingMonitor(true);
    setError(null);
    try {
      const [monitorRes, statusesRes] = await Promise.all([
        adminService.judge0Monitor(),
        submissionService.statuses().catch(() => null),
      ]);
      setMonitor(monitorRes);
      if (statusesRes) setJudge0Statuses(statusesRes);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể làm mới trạng thái Judge0."
      );
    } finally {
      setRefreshingMonitor(false);
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!judge0Settings) return;
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const res = await adminService.updateJudge0Config({
        judge0_api_url: judge0Settings.judge0_api_url,
        judge0_api_key: judge0Settings.judge0_api_key ?? "",
        default_cpu_time_limit: Number(judge0Settings.default_cpu_time_limit),
        default_memory_limit: Number(judge0Settings.default_memory_limit),
        max_submission_batch_size: Number(
          judge0Settings.max_submission_batch_size
        ),
        polling_max_attempts: Number(judge0Settings.polling_max_attempts),
        polling_interval_ms: Number(judge0Settings.polling_interval_ms),
        enable_per_process_limits: Boolean(
          judge0Settings.enable_per_process_limits
        ),
      });
      setJudge0Settings(res.settings);
      setNotice(res.message);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể lưu cấu hình Judge0."
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const maxDailyVal = Math.max(
    1,
    ...(daily?.chart_data.map((d) =>
      Math.max(d.submissions_count, d.assignments_created)
    ) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Quản trị hệ thống
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Thống kê vận hành, phân quyền tài khoản và giám sát máy chủ chấm
            Judge0.
          </p>
        </div>

        <SegmentedTabs<AdminTab>
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: "overview", label: "Thống kê" },
            { value: "users", label: "Người dùng", count: stats?.total_users },
            { value: "judge0", label: "Judge0 & Queue" },
          ]}
        />
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}
      {notice ? <AlertBanner tone="success" message={notice} /> : null}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : null}

      {!loading && activeTab === "overview" ? (
        <div className="space-y-6">
          <Panel>
            <div className="grid grid-cols-2 divide-y divide-[var(--border-subtle)] sm:grid-cols-3 lg:grid-cols-6 sm:divide-x sm:divide-y-0">
              {[
                { label: "Tổng tài khoản", value: stats?.total_users ?? 0 },
                { label: "Giảng viên", value: stats?.total_lecturers ?? 0 },
                { label: "Sinh viên", value: stats?.total_students ?? 0 },
                { label: "Khóa học", value: stats?.total_courses ?? 0 },
                { label: "Bài tập", value: stats?.total_assignments ?? 0 },
                { label: "Lượt nộp bài", value: stats?.total_submissions ?? 0 },
              ].map((kpi) => (
                <div key={kpi.label} className="px-4 py-4">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="Tần suất nộp bài & tạo bài tập theo ngày"
              description={
                daily
                  ? `${daily.summary.from} đến ${daily.summary.to} · Tổng ${daily.summary.total_submissions} lượt nộp (${daily.summary.total_accepted_submissions} AC)`
                  : undefined
              }
              actions={
                <div className="flex items-center gap-1.5">
                  {[7, 14, 30].map((d) => (
                    <Button
                      key={d}
                      size="sm"
                      variant={days === d ? "primary" : "secondary"}
                      loading={loadingChart && days === d}
                      onClick={() => handleChangeDays(d)}
                    >
                      {d} ngày
                    </Button>
                  ))}
                </div>
              }
            />

            {daily ? (
              <div className="p-5">
                <div className="mb-4 flex flex-wrap items-center gap-5 text-xs text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-solid)]" />
                    Tổng lượt nộp
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[var(--status-success-fg)]" />
                    Đạt (Accepted)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[var(--border-strong)]" />
                    Bài tập mới
                  </span>
                </div>

                <div className="flex h-52 items-end gap-1.5 border-b border-[var(--border-subtle)] pb-2 overflow-x-auto">
                  {daily.chart_data.map((pt) => {
                    const subHeight = Math.round(
                      (pt.submissions_count / maxDailyVal) * 100
                    );
                    const acHeight = Math.round(
                      (pt.accepted_submissions_count / maxDailyVal) * 100
                    );
                    const assignHeight = Math.round(
                      (pt.assignments_created / maxDailyVal) * 100
                    );
                    return (
                      <div
                        key={pt.date}
                        title={`${pt.date}: ${pt.submissions_count} bài nộp (${pt.accepted_submissions_count} AC), ${pt.assignments_created} bài tập`}
                        className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <div className="flex w-full max-w-[34px] flex-1 items-end justify-center gap-0.5">
                          <div
                            style={{ height: `${Math.max(subHeight, 3)}%` }}
                            className="w-2.5 rounded-t-xs bg-[var(--accent-solid)]/85 transition-all"
                          />
                          <div
                            style={{ height: `${Math.max(acHeight, 3)}%` }}
                            className="w-2.5 rounded-t-xs bg-[var(--status-success-fg)]/85 transition-all"
                          />
                          <div
                            style={{ height: `${Math.max(assignHeight, 3)}%` }}
                            className="w-2 rounded-t-xs bg-[var(--border-strong)] transition-all"
                          />
                        </div>
                        <span className="font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
                          {pt.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-[var(--ink-muted)]">
                      Trung bình bài tập / ngày
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                      {daily.summary.avg_assignments_per_day}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--ink-muted)]">
                      Trung bình lượt nộp / ngày
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                      {daily.summary.avg_submissions_per_day}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--ink-muted)]">
                      Tỷ lệ đạt (AC) trong kỳ
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                      {daily.summary.total_submissions > 0
                        ? `${Math.round(
                            (daily.summary.total_accepted_submissions /
                              daily.summary.total_submissions) *
                              100
                          )}%`
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </Panel>

          <SubmissionAnalytics
            title="Phân tích bài nộp theo lớp, bài tập & trạng thái"
            description="Lọc đa chiều theo lớp/môn học, bài tập hoặc kết quả chấm để theo dõi tỷ lệ đạt và phổ điểm toàn hệ thống."
            courses={courses}
            assignments={assignments}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <PanelHeader
                title="Cơ cấu tài khoản hệ thống"
                description={`Tổng ${stats?.total_users ?? 0} tài khoản đã đăng ký`}
              />
              <div className="space-y-3.5 p-5 text-xs">
                {(() => {
                  const totalUsers = Math.max(1, stats?.total_users ?? 0);
                  const admins = Math.max(
                    0,
                    (stats?.total_users ?? 0) -
                      (stats?.total_students ?? 0) -
                      (stats?.total_lecturers ?? 0)
                  );
                  const rows = [
                    {
                      label: "Sinh viên",
                      count: stats?.total_students ?? 0,
                      color: "bg-[var(--accent-solid)]",
                    },
                    {
                      label: "Giảng viên",
                      count: stats?.total_lecturers ?? 0,
                      color: "bg-[var(--status-success-fg)]",
                    },
                    {
                      label: "Quản trị viên",
                      count: admins,
                      color: "bg-[var(--status-warning-fg)]",
                    },
                  ];
                  return rows.map((r) => {
                    const pct = Math.round((r.count / totalUsers) * 100);
                    return (
                      <div key={r.label}>
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[var(--ink-primary)]">
                            {r.label}
                          </span>
                          <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                            {r.count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-sunken)]">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${r.color}`}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </Panel>

            <Panel>
              <PanelHeader
                title="Ngôn ngữ lập trình trong bài tập"
                description={`Thống kê trên ${assignments.length} bài tập hiện có`}
              />
              <div className="space-y-3.5 p-5 text-xs">
                {(() => {
                  const langCounts = new Map<string, number>();
                  for (const a of assignments) {
                    const key = a.language_name || "Khác";
                    langCounts.set(key, (langCounts.get(key) ?? 0) + 1);
                  }
                  const entries = Array.from(langCounts.entries())
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);
                  const totalAssign = Math.max(1, assignments.length);
                  if (entries.length === 0) {
                    return (
                      <p className="text-[var(--ink-secondary)]">
                        Chưa có dữ liệu bài tập.
                      </p>
                    );
                  }
                  return entries.map(([lang, count]) => {
                    const pct = Math.round((count / totalAssign) * 100);
                    return (
                      <div key={lang}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[var(--ink-primary)]">
                            {lang}
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-[var(--ink-secondary)]">
                            {count} bài ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-sunken)]">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[var(--accent-solid)]/80"
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </Panel>
          </div>
        </div>
      ) : null}

      {!loading && activeTab === "users" ? (
        <Panel>
          <PanelHeader
            title="Quản lý tài khoản & phân quyền"
            description="Cấp quyền Giảng viên/Admin hoặc khóa tài khoản vi phạm (tự thu hồi token Sanctum)."
          />
          <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
            <form
              onSubmit={handleFilterUsers}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
                <Input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Tìm tên, email, MSSV..."
                  className="pl-9"
                />
              </div>
              <Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleName | "")}
                className="sm:w-40"
              >
                <option value="">Tất cả vai trò</option>
                <option value="student">Sinh viên</option>
                <option value="lecturer">Giảng viên</option>
                <option value="admin">Quản trị viên</option>
              </Select>
              <Select
                value={activeFilter}
                onChange={(e) =>
                  setActiveFilter(e.target.value as "" | "1" | "0")
                }
                className="sm:w-40"
              >
                <option value="">Mọi trạng thái</option>
                <option value="1">Đang hoạt động</option>
                <option value="0">Đã khóa</option>
              </Select>
              <Button type="submit" variant="secondary" loading={loadingUsers}>
                Lọc danh sách
              </Button>
            </form>
          </div>

          {users.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="Không có người dùng phù hợp"
                description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
              />
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Người dùng</th>
                    <th className="px-5 py-3">MSSV</th>
                    <th className="px-5 py-3">Vai trò</th>
                    <th className="px-5 py-3">Trạng thái</th>
                    <th className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const busy = busyUserId === u.id;
                    return (
                      <tr key={u.id}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[var(--ink-primary)]">
                            {u.name}
                          </p>
                          <p className="text-xs text-[var(--ink-secondary)]">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--ink-secondary)]">
                          {u.student_id || "—"}
                        </td>
                        <td className="px-5 py-3">
                          <Select
                            aria-label={`Vai trò của ${u.name}`}
                            value={u.role?.name || "student"}
                            disabled={busy || isSelf}
                            onChange={(e) =>
                              handleRoleChange(u.id, e.target.value as RoleName)
                            }
                            className="h-8 w-36 text-xs"
                          >
                            <option value="student">Sinh viên</option>
                            <option value="lecturer">Giảng viên</option>
                            <option value="admin">Quản trị viên</option>
                          </Select>
                        </td>
                        <td className="px-5 py-3">
                          <Badge tone={u.is_active ? "success" : "danger"}>
                            {u.is_active ? "Hoạt động" : "Đã khóa"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            size="sm"
                            variant={u.is_active ? "danger" : "secondary"}
                            disabled={isSelf}
                            loading={busy}
                            onClick={() => handleToggleLock(u)}
                          >
                            {u.is_active ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                Khóa
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                Mở khóa
                              </>
                            )}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              meta={usersMeta}
              loading={loadingUsers}
              onPageChange={(page) => void fetchUsers(page)}
            />
          </>
          )}
        </Panel>
      ) : null}

      {!loading && activeTab === "judge0" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Panel>
              <PanelHeader
                title="Giám sát Judge0 & Queue"
                actions={
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={refreshingMonitor}
                    onClick={handleRefreshMonitor}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Làm mới
                  </Button>
                }
              />
              <div className="space-y-4 p-5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                    <Server className="h-4 w-4" strokeWidth={1.75} />
                    Trạng thái Judge0
                  </span>
                  <Badge tone={monitor?.online ? "success" : "danger"}>
                    {monitor?.online ? "Online" : "Offline"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--ink-secondary)]">Endpoint</span>
                  <span className="font-mono text-xs text-[var(--ink-primary)]">
                    {monitor?.url || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                    <Activity className="h-4 w-4" strokeWidth={1.75} />
                    Độ trễ phản hồi
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[var(--ink-primary)]">
                    {monitor?.latency_ms !== null &&
                    monitor?.latency_ms !== undefined
                      ? `${monitor.latency_ms} ms`
                      : "—"}
                  </span>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    Hàng đợi Laravel ({monitor?.laravel_queue.connection || "database"})
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-3">
                      <p className="text-xs text-[var(--ink-muted)]">
                        Pending jobs
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                        {monitor?.laravel_queue.pending_jobs ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-3">
                      <p className="text-xs text-[var(--ink-muted)]">
                        Failed jobs
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--status-danger-fg)]">
                        {monitor?.laravel_queue.failed_jobs ?? 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </div>

          <div className="lg:col-span-7">
            <Panel>
              <PanelHeader
                title="Cấu hình thông số Judge0"
                description="Lưu trực tiếp vào bảng system_settings của backend."
              />
              {judge0Settings ? (
                <form onSubmit={handleSaveConfig} className="space-y-4 p-5">
                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-primary)]">
                      Judge0 API URL
                    </label>
                    <Input
                      type="url"
                      required
                      value={judge0Settings.judge0_api_url}
                      onChange={(e) =>
                        setJudge0Settings({
                          ...judge0Settings,
                          judge0_api_url: e.target.value,
                        })
                      }
                      className="mt-1.5 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--ink-primary)]">
                      Judge0 API Key (tùy chọn)
                    </label>
                    <Input
                      type="text"
                      value={judge0Settings.judge0_api_key ?? ""}
                      onChange={(e) =>
                        setJudge0Settings({
                          ...judge0Settings,
                          judge0_api_key: e.target.value,
                        })
                      }
                      placeholder="API Key (nếu có)"
                      className="mt-1.5 font-mono"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-primary)]">
                        CPU Time Limit mặc định (ms)
                      </label>
                      <Input
                        type="number"
                        min={100}
                        max={15000}
                        required
                        value={judge0Settings.default_cpu_time_limit}
                        onChange={(e) =>
                          setJudge0Settings({
                            ...judge0Settings,
                            default_cpu_time_limit: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-primary)]">
                        Memory Limit mặc định (KB)
                      </label>
                      <Input
                        type="number"
                        min={16384}
                        max={512000}
                        required
                        value={judge0Settings.default_memory_limit}
                        onChange={(e) =>
                          setJudge0Settings({
                            ...judge0Settings,
                            default_memory_limit: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-primary)]">
                        Batch size tối đa
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        required
                        value={judge0Settings.max_submission_batch_size}
                        onChange={(e) =>
                          setJudge0Settings({
                            ...judge0Settings,
                            max_submission_batch_size: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-primary)]">
                        Polling attempts
                      </label>
                      <Input
                        type="number"
                        min={5}
                        max={60}
                        required
                        value={judge0Settings.polling_max_attempts}
                        onChange={(e) =>
                          setJudge0Settings({
                            ...judge0Settings,
                            polling_max_attempts: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 font-mono tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[var(--ink-primary)]">
                        Polling interval (ms)
                      </label>
                      <Input
                        type="number"
                        min={100}
                        max={2000}
                        required
                        value={judge0Settings.polling_interval_ms}
                        onChange={(e) =>
                          setJudge0Settings({
                            ...judge0Settings,
                            polling_interval_ms: Number(e.target.value),
                          })
                        }
                        className="mt-1.5 font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-[var(--ink-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(judge0Settings.enable_per_process_limits)}
                      onChange={(e) =>
                        setJudge0Settings({
                          ...judge0Settings,
                          enable_per_process_limits: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
                    />
                    <span>Bật giới hạn tài nguyên theo tiến trình (per-process limits)</span>
                  </label>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" loading={savingConfig}>
                      Lưu cấu hình Judge0
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="p-6">
                  <EmptyState
                    title="Chưa tải được cấu hình Judge0"
                    description="Kiểm tra lại kết nối tới backend Laravel."
                  />
                </div>
              )}
            </Panel>

            <Panel>
              <PanelHeader
                title="Bảng mã trạng thái Judge0"
                description="Danh sách mã trạng thái chấm bài trả về trực tiếp từ Judge0 API (/api/judge0/statuses)."
              />
              {judge0Statuses.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="Chưa có dữ liệu trạng thái"
                    description="Nhấn làm mới trạng thái hoặc kiểm tra kết nối Judge0."
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 p-5">
                  {judge0Statuses.map((st) => (
                    <div
                      key={st.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3 py-1.5 text-xs"
                    >
                      <span className="font-mono font-semibold tabular-nums text-[var(--accent-solid)]">
                        {st.id}
                      </span>
                      <span className="text-[var(--ink-primary)]">
                        {st.description}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </div>
      ) : null}
    </div>
  );
}
