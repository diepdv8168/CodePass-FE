"use client";

import type { FormEvent } from "react";
import { Search, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import type { AssignmentLeaderboardResponse } from "@/types/assignment";

interface AssignmentLeaderboardPanelProps {
  leaderboard: AssignmentLeaderboardResponse | null;
  lbQuery: string;
  lbMaxRank: string;
  lbMinScore: string;
  loading: boolean;
  onQueryChange: (v: string) => void;
  onMaxRankChange: (v: string) => void;
  onMinScoreChange: (v: string) => void;
  onFilter: (e: FormEvent) => void;
}

export function AssignmentLeaderboardPanel({
  leaderboard,
  lbQuery,
  lbMaxRank,
  lbMinScore,
  loading,
  onQueryChange,
  onMaxRankChange,
  onMinScoreChange,
  onFilter,
}: AssignmentLeaderboardPanelProps) {
  return (
    <Panel>
      <form
        onSubmit={onFilter}
        className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] p-3.5"
      >
        <div className="relative flex-1 min-w-[140px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <Input
            value={lbQuery}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Tên / MSSV..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Input
          type="number"
          min={1}
          value={lbMaxRank}
          onChange={(e) => onMaxRankChange(e.target.value)}
          placeholder="Top N"
          className="h-8 w-20 font-mono text-xs tabular-nums"
        />
        <Input
          type="number"
          min={0}
          value={lbMinScore}
          onChange={(e) => onMinScoreChange(e.target.value)}
          placeholder="Điểm >="
          className="h-8 w-24 font-mono text-xs tabular-nums"
        />
        <Button type="submit" size="sm" variant="secondary" loading={loading}>
          Lọc
        </Button>
      </form>

      {!leaderboard || leaderboard.leaderboard.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Trophy className="h-5 w-5" strokeWidth={1.75} />}
            title="Chưa có dữ liệu xếp hạng"
            description="Sinh viên có điểm cao nhất và nộp sớm nhất sẽ đứng đầu bảng."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 font-medium text-[var(--ink-secondary)]">
              <tr>
                <th className="px-4 py-2.5">Hạng</th>
                <th className="px-4 py-2.5">Sinh viên</th>
                <th className="px-4 py-2.5 text-right">Điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {leaderboard.leaderboard.map((row) => (
                <tr key={row.user_id}>
                  <td className="px-4 py-2.5 font-mono font-semibold tabular-nums">
                    #{row.rank}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-[var(--ink-primary)]">
                      {row.user?.name || "Sinh viên"}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {row.user?.student_id || "—"} · {row.submissions_count}{" "}
                      lượt
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                    {row.max_score}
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
