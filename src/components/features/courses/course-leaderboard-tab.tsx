"use client";

import type { FormEvent } from "react";
import { Search, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { CourseLeaderboardResponse } from "@/types/course";

interface CourseLeaderboardTabProps {
  leaderboard: CourseLeaderboardResponse | null;
  lbQuery: string;
  lbMaxRank: string;
  lbMinScore: string;
  loading: boolean;
  onQueryChange: (v: string) => void;
  onMaxRankChange: (v: string) => void;
  onMinScoreChange: (v: string) => void;
  onSearch: (e: FormEvent) => void;
}

export function CourseLeaderboardTab({
  leaderboard,
  lbQuery,
  lbMaxRank,
  lbMinScore,
  loading,
  onQueryChange,
  onMaxRankChange,
  onMinScoreChange,
  onSearch,
}: CourseLeaderboardTabProps) {
  return (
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
          onSubmit={onSearch}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
            <Input
              value={lbQuery}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Tên / MSSV..."
              className="pl-9"
            />
          </div>
          <Input
            type="number"
            min={1}
            value={lbMaxRank}
            onChange={(e) => onMaxRankChange(e.target.value)}
            placeholder="Top N"
            className="sm:w-32 font-mono tabular-nums"
          />
          <Input
            type="number"
            min={0}
            value={lbMinScore}
            onChange={(e) => onMinScoreChange(e.target.value)}
            placeholder="Điểm >="
            className="sm:w-32 font-mono tabular-nums"
          />
          <Button type="submit" variant="secondary" loading={loading}>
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
  );
}
