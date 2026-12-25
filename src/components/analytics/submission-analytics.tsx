"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Select } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { submissionService } from "@/services/submission.service";
import { ApiRequestError } from "@/types/api";
import type { Assignment } from "@/types/assignment";
import type { Course } from "@/types/course";
import type { Submission } from "@/types/submission";

interface SubmissionAnalyticsProps {
  title?: string;
  description?: string;
  courses: Course[];
  assignments: Assignment[];
}

interface StatusSlice {
  key: string;
  label: string;
  count: number;
  color: string;
}

export function SubmissionAnalytics({
  title = "Phân tích kết quả làm bài & tỷ lệ đạt",
  description = "Lọc theo lớp học, bài tập hoặc trạng thái nộp bài để đánh giá mức độ hoàn thành của sinh viên.",
  courses,
  assignments,
}: SubmissionAnalyticsProps) {
  const [courseId, setCourseId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const visibleAssignments = useMemo(() => {
    if (!courseId) return assignments;
    return assignments.filter((a) => String(a.course_id) === courseId);
  }, [assignments, courseId]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const baseParams = {
          course_id: courseId ? Number(courseId) : undefined,
          assignment_id: assignmentId ? Number(assignmentId) : undefined,
          status: statusFilter || undefined,
          per_page: 100,
        };
        const first = await submissionService.list({ ...baseParams, page: 1 });
        let allItems = [...first.items];

        // Fetch up to 2 more pages if dataset > 100 so charts reflect full data
        if (first.meta.total_pages > 1) {
          const extraPages = Math.min(first.meta.total_pages, 3);
          const rest = await Promise.all(
            Array.from({ length: extraPages - 1 }, (_, idx) =>
              submissionService.list({ ...baseParams, page: idx + 2 })
            )
          );
          rest.forEach((r) => {
            allItems = allItems.concat(r.items);
          });
        }

        if (!active) return;
        setSubmissions(allItems);
        setTotalMatching(first.meta.total);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Không thể tải dữ liệu phân tích bài nộp."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [courseId, assignmentId, statusFilter]);

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId);
    if (
      assignmentId &&
      nextCourseId &&
      !assignments.some(
        (a) =>
          String(a.id) === assignmentId && String(a.course_id) === nextCourseId
      )
    ) {
      setAssignmentId("");
    }
  };

  const resetFilters = () => {
    setCourseId("");
    setAssignmentId("");
    setStatusFilter("");
  };

  const stats = useMemo(() => {
    const total = submissions.length;
    let ac = 0;
    let partial = 0;
    let wa = 0;
    let errCount = 0;
    let pending = 0;
    let scoreSum = 0;

    const buckets = [
      { label: "0–20", min: 0, max: 20, count: 0 },
      { label: "21–40", min: 21, max: 40, count: 0 },
      { label: "41–60", min: 41, max: 60, count: 0 },
      { label: "61–80", min: 61, max: 80, count: 0 },
      { label: "81–100", min: 81, max: 100, count: 0 },
    ];

    const byAssignment = new Map<
      number,
      {
        id: number;
        title: string;
        ac: number;
        partial: number;
        fail: number;
        total: number;
      }
    >();

    for (const s of submissions) {
      scoreSum += s.total_score;
      const st = s.overall_status;

      if (st === "accepted") ac++;
      else if (st === "partial") partial++;
      else if (st === "wrong_answer") wa++;
      else if (st === "pending" || st === "running") pending++;
      else errCount++;

      const maxScore = s.assignment?.max_score || 100;
      const pct = Math.min(
        100,
        Math.max(0, Math.round((s.total_score / maxScore) * 100))
      );
      const bucket = buckets.find((b) => pct >= b.min && pct <= b.max);
      if (bucket) bucket.count++;

      const entry = byAssignment.get(s.assignment_id) ?? {
        id: s.assignment_id,
        title: s.assignment?.title || "Bài tập",
        ac: 0,
        partial: 0,
        fail: 0,
        total: 0,
      };
      entry.total++;
      if (st === "accepted") entry.ac++;
      else if (st === "partial") entry.partial++;
      else if (st !== "pending" && st !== "running") entry.fail++;
      byAssignment.set(s.assignment_id, entry);
    }

    const slices: StatusSlice[] = [
      { key: "accepted", label: "Đạt (AC)", count: ac, color: "#047857" },
      {
        key: "partial",
        label: "Đạt một phần",
        count: partial,
        color: "#b45309",
      },
      {
        key: "wrong_answer",
        label: "Sai kết quả (WA)",
        count: wa,
        color: "#b91c1c",
      },
      {
        key: "error",
        label: "Lỗi biên dịch / thực thi",
        count: errCount,
        color: "#7c3aed",
      },
      {
        key: "pending",
        label: "Đang chờ / Đang chấm",
        count: pending,
        color: "#647084",
      },
    ];

    const passRate = total > 0 ? Math.round((ac / total) * 100) : 0;
    const avgScore = total > 0 ? Math.round((scoreSum / total) * 10) / 10 : 0;
    const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count));

    const assignmentBreakdown = Array.from(byAssignment.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    return {
      total,
      ac,
      failTotal: wa + errCount,
      passRate,
      avgScore,
      slices,
      buckets,
      maxBucketCount,
      assignmentBreakdown,
    };
  }, [submissions]);

  // Donut SVG geometry (radius = 48, circumference = 2 * pi * 48 ≈ 301.59)
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = useMemo(() => {
    if (stats.total === 0) return [];
    let offset = 0;
    return stats.slices
      .filter((s) => s.count > 0)
      .map((s) => {
        const length = (s.count / stats.total) * circumference;
        const seg = { ...s, length, offset };
        offset += length;
        return seg;
      });
  }, [stats.slices, stats.total, circumference]);

  const hasFilters = Boolean(courseId || assignmentId || statusFilter);

  return (
    <Panel>
      <PanelHeader
        title={title}
        description={description}
        actions={
          hasFilters ? (
            <Button size="sm" variant="secondary" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại bộ lọc
            </Button>
          ) : null
        }
      />

      {/* Multi-dimension Filters */}
      <div className="grid gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-5 py-3.5 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium text-[var(--ink-secondary)]">
            Lọc theo lớp / môn học
          </label>
          <Select
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="mt-1 text-xs"
          >
            <option value="">Tất cả lớp / môn học</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.code}] {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[var(--ink-secondary)]">
            Lọc theo bài tập
          </label>
          <Select
            value={assignmentId}
            onChange={(e) => setAssignmentId(e.target.value)}
            className="mt-1 text-xs"
          >
            <option value="">Tất cả bài tập</option>
            {visibleAssignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[var(--ink-secondary)]">
            Lọc theo trạng thái bài nộp
          </label>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 text-xs"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="accepted">Đạt (AC)</option>
            <option value="partial">Đạt một phần</option>
            <option value="wrong_answer">Sai kết quả (WA)</option>
            <option value="error">Lỗi biên dịch / thực thi</option>
            <option value="running">Đang chấm</option>
            <option value="pending">Đang chờ</option>
          </Select>
        </div>
      </div>

      {error ? (
        <div className="p-5">
          <AlertBanner tone="danger" message={error} />
        </div>
      ) : loading ? (
        <div className="grid gap-4 p-5 lg:grid-cols-3">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : stats.total === 0 ? (
        <div className="p-6">
          <EmptyState
            title="Chưa có bài nộp phù hợp với bộ lọc"
            description="Thử chọn môn học, bài tập hoặc trạng thái khác để xem biểu đồ phân tích."
          />
        </div>
      ) : (
        <div className="space-y-6 p-5">
          {/* Summary strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3.5 py-2.5">
              <p className="text-[11px] text-[var(--ink-muted)]">
                Lượt nộp khớp bộ lọc
              </p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                {totalMatching}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3.5 py-2.5">
              <p className="text-[11px] text-[var(--ink-muted)]">
                Tỷ lệ đạt (AC)
              </p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[var(--status-success-fg)]">
                {stats.passRate}%
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3.5 py-2.5">
              <p className="text-[11px] text-[var(--ink-muted)]">
                Không đạt (WA / Lỗi)
              </p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[var(--status-danger-fg)]">
                {stats.failTotal}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3.5 py-2.5">
              <p className="text-[11px] text-[var(--ink-muted)]">
                Điểm trung bình
              </p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                {stats.avgScore}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Chart 1: Donut Pass vs Fail */}
            <div className="rounded-xl border border-[var(--border-subtle)] p-4 lg:col-span-5">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Tỷ lệ Đạt so với Không đạt
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Phân bố kết quả chấm Judge0
              </p>

              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative h-36 w-36 shrink-0">
                  <svg
                    viewBox="0 0 120 120"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label={`Tỷ lệ đạt ${stats.passRate}%`}
                  >
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke="var(--surface-sunken)"
                      strokeWidth="16"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={`${seg.length} ${circumference}`}
                        strokeDashoffset={-seg.offset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-[var(--ink-primary)]">
                      {stats.passRate}%
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      Đạt AC
                    </span>
                  </div>
                </div>

                <ul className="flex-1 w-full space-y-2 text-xs">
                  {stats.slices.map((s) => {
                    const pct =
                      stats.total > 0
                        ? Math.round((s.count / stats.total) * 100)
                        : 0;
                    return (
                      <li
                        key={s.key}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-xs"
                            style={{ backgroundColor: s.color }}
                          />
                          <span>{s.label}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[var(--ink-primary)]">
                          {s.count}{" "}
                          <span className="text-[var(--ink-muted)]">
                            ({pct}%)
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Chart 2: Score Distribution Histogram */}
            <div className="rounded-xl border border-[var(--border-subtle)] p-4 lg:col-span-3">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Phổ điểm (% điểm tối đa)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Số bài theo từng ngưỡng điểm
              </p>

              <div className="mt-5 flex h-40 items-end gap-2.5 border-b border-[var(--border-subtle)] pb-2">
                {stats.buckets.map((b) => {
                  const pctHeight = Math.round(
                    (b.count / stats.maxBucketCount) * 100
                  );
                  return (
                    <div
                      key={b.label}
                      className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--ink-secondary)]">
                        {b.count}
                      </span>
                      <div
                        style={{
                          height: `${b.count > 0 ? Math.max(pctHeight, 8) : 2}%`,
                        }}
                        className="w-full max-w-[32px] rounded-t-sm bg-[var(--accent-solid)]/85 transition-all"
                      />
                      <span className="font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
                        {b.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chart 3: Per-Assignment Stacked Pass vs Fail */}
            <div className="rounded-xl border border-[var(--border-subtle)] p-4 lg:col-span-4">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Mức độ hoàn thành theo bài tập
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Nhấn vào bài tập để lọc sâu
              </p>

              <div className="mt-4 space-y-3">
                {stats.assignmentBreakdown.map((item) => {
                  const acPct = Math.round((item.ac / item.total) * 100);
                  const partialPct = Math.round(
                    (item.partial / item.total) * 100
                  );
                  const failPct = Math.max(0, 100 - acPct - partialPct);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setAssignmentId((prev) =>
                          prev === String(item.id) ? "" : String(item.id)
                        )
                      }
                      className="block w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)]">
                          {item.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                          {item.ac}/{item.total} AC ({acPct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-sunken)]">
                        {acPct > 0 ? (
                          <div
                            style={{ width: `${acPct}%` }}
                            className="bg-[var(--status-success-fg)]"
                          />
                        ) : null}
                        {partialPct > 0 ? (
                          <div
                            style={{ width: `${partialPct}%` }}
                            className="bg-[var(--status-warning-fg)]"
                          />
                        ) : null}
                        {failPct > 0 ? (
                          <div
                            style={{ width: `${failPct}%` }}
                            className="bg-[var(--status-danger-fg)]"
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
