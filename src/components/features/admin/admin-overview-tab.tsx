"use client";

import { SubmissionAnalytics } from "@/components/analytics/submission-analytics";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { AdminStats, DailyReportResponse } from "@/types/admin";
import type { Assignment } from "@/types/assignment";
import type { Course } from "@/types/course";

interface AdminOverviewTabProps {
  stats: AdminStats | null;
  daily: DailyReportResponse | null;
  days: number;
  loadingChart: boolean;
  courses: Course[];
  assignments: Assignment[];
  onChangeDays: (days: number) => void;
}

export function AdminOverviewTab({
  stats,
  daily,
  days,
  loadingChart,
  courses,
  assignments,
  onChangeDays,
}: AdminOverviewTabProps) {
  const maxDailyVal = Math.max(
    1,
    ...(daily?.chart_data.map((d) =>
      Math.max(d.submissions_count, d.assignments_created)
    ) ?? [1])
  );

  return (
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
                  onClick={() => onChangeDays(d)}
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
  );
}
