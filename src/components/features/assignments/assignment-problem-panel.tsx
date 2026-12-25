"use client";

import { Panel } from "@/components/ui/panel";
import type { Assignment } from "@/types/assignment";

interface AssignmentProblemPanelProps {
  assignment: Assignment;
}

export function AssignmentProblemPanel({
  assignment,
}: AssignmentProblemPanelProps) {
  return (
    <Panel>
      <div className="p-5">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Mô tả yêu cầu
        </h2>
        <div className="mt-2.5 max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
          {assignment.description}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] p-5">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
          Test case mẫu
        </h3>
        {!assignment.test_cases || assignment.test_cases.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Bài tập này chưa có test case mẫu công khai.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {assignment.test_cases.map((tc, index) => (
              <div
                key={tc.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/55 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Ví dụ {index + 1}
                    {!tc.is_sample ? " (Ẩn)" : ""}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                    {tc.score} điểm
                  </span>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Input
                    </p>
                    <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 font-mono text-xs">
                      {tc.input ?? "(trống)"}
                    </pre>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Expected Output
                    </p>
                    <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 font-mono text-xs">
                      {tc.expected_output ?? "(trống)"}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
