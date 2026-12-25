"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ShieldAlert } from "lucide-react";
import { AdminJudge0Tab } from "@/components/features/admin/admin-judge0-tab";
import { AdminOverviewTab } from "@/components/features/admin/admin-overview-tab";
import { AdminUsersTab } from "@/components/features/admin/admin-users-tab";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Panel, SegmentedTabs } from "@/components/ui/panel";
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
        is_active: activeFilter === "" ? undefined : activeFilter === "1",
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
        <AdminOverviewTab
          stats={stats}
          daily={daily}
          days={days}
          loadingChart={loadingChart}
          courses={courses}
          assignments={assignments}
          onChangeDays={(d) => void handleChangeDays(d)}
        />
      ) : null}

      {!loading && activeTab === "users" ? (
        <AdminUsersTab
          currentUserId={currentUser?.id}
          users={users}
          usersMeta={usersMeta}
          userQuery={userQuery}
          roleFilter={roleFilter}
          activeFilter={activeFilter}
          loadingUsers={loadingUsers}
          busyUserId={busyUserId}
          onQueryChange={setUserQuery}
          onRoleFilterChange={setRoleFilter}
          onActiveFilterChange={setActiveFilter}
          onFilterSubmit={(e) => void handleFilterUsers(e)}
          onRoleChange={(uid, role) => void handleRoleChange(uid, role)}
          onToggleLock={(u) => void handleToggleLock(u)}
          onPageChange={(page) => void fetchUsers(page)}
        />
      ) : null}

      {!loading && activeTab === "judge0" ? (
        <AdminJudge0Tab
          monitor={monitor}
          judge0Settings={judge0Settings}
          judge0Statuses={judge0Statuses}
          refreshingMonitor={refreshingMonitor}
          savingConfig={savingConfig}
          onRefreshMonitor={() => void handleRefreshMonitor()}
          onSettingsChange={setJudge0Settings}
          onSaveConfig={(e) => void handleSaveConfig(e)}
        />
      ) : null}
    </div>
  );
}
