"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import {
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  TerminalSquare,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatSubmissionStatus } from "@/lib/format";
import type { Assignment } from "@/types/assignment";
import type { Submission, SubmissionPollingStatus } from "@/types/submission";

interface AssignmentCodeSandboxProps {
  assignment: Assignment;
  isStaff: boolean;
  sourceCode: string;
  submitting: boolean;
  pollingStatus: SubmissionPollingStatus | null;
  latestSubmission: Submission | null;
  onSourceCodeChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
}

export function AssignmentCodeSandbox({
  assignment,
  isStaff,
  sourceCode,
  submitting,
  pollingStatus,
  latestSubmission,
  onSourceCodeChange,
  onSubmit,
}: AssignmentCodeSandboxProps) {
  const liveStatus = pollingStatus
    ? formatSubmissionStatus(pollingStatus.overall_status)
    : null;
  const lineCount = Math.max(18, sourceCode.split("\n").length);

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSubmit}
        className="surface-code rounded-xl overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-code)] bg-[var(--surface-code-chrome)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-on-code)]">
            <TerminalSquare
              className="h-4 w-4 text-[var(--accent-solid)]"
              strokeWidth={1.75}
            />
            <span className="font-mono">
              {assignment.language_name || "Mã nguồn"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onSourceCodeChange("")}
              disabled={!sourceCode || submitting}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa code
            </Button>
            <Button type="submit" size="sm" loading={submitting}>
              <Play className="h-3.5 w-3.5" strokeWidth={2} />
              {isStaff ? "Chạy thử test case" : "Nộp bài chấm"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-[2.75rem_1fr] bg-[var(--surface-code)]">
          <div
            aria-hidden="true"
            className="select-none border-r border-[var(--border-subtle)] bg-[var(--surface-code-gutter)] py-3.5 pr-2.5 text-right font-mono text-xs leading-6 text-[var(--ink-code-muted)] tabular-nums"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i + 1}>{i + 1}</div>
            ))}
          </div>
          <textarea
            rows={18}
            required
            spellCheck={false}
            value={sourceCode}
            onChange={(e) => onSourceCodeChange(e.target.value)}
            placeholder="// Nhập mã nguồn..."
            className="w-full resize-y bg-[var(--surface-code)] px-3.5 py-3.5 font-mono text-xs leading-6 text-[var(--ink-on-code)] placeholder:text-[var(--ink-code-muted)]/75 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-code)] bg-[var(--surface-code-chrome)] px-4 py-2 text-[11px] text-[var(--ink-code-muted)]">
          <span>Judge0 Queue Worker tự động chấm sau khi nộp</span>
          <span className="font-mono tabular-nums">
            {sourceCode.length} ký tự ·{" "}
            {sourceCode ? sourceCode.split("\n").length : 0} dòng
          </span>
        </div>
      </form>

      {pollingStatus && liveStatus ? (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Kết quả chấm tất cả Test Case
                </p>
                <Badge tone={liveStatus.tone}>{liveStatus.label}</Badge>
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--status-success-fg)] tabular-nums">
                  {pollingStatus.passed_count} đúng
                </span>{" "}
                ·{" "}
                <span className="font-semibold text-[var(--status-danger-fg)] tabular-nums">
                  {Math.max(
                    0,
                    pollingStatus.total_count - pollingStatus.passed_count
                  )}{" "}
                  sai
                </span>{" "}
                /{" "}
                <span className="font-mono tabular-nums">
                  {pollingStatus.total_count} test case
                </span>{" "}
                · Điểm:{" "}
                <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                  {pollingStatus.total_score}
                </span>
              </p>
            </div>

            <Link
              href={`/submissions/${pollingStatus.submission_id}`}
              className="text-xs font-medium text-[var(--accent-solid)] hover:underline"
            >
              Mở trang chi tiết
            </Link>
          </div>

          {!pollingStatus.is_finished ? (
            <div className="flex items-center gap-2.5 px-5 py-5 text-sm text-[var(--ink-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-solid)]" />
              <span>
                Hệ thống đang chấm toàn bộ {pollingStatus.total_count} test case
                qua Judge0, kết quả sẽ hiển thị ngay khi hoàn tất...
              </span>
            </div>
          ) : latestSubmission?.results &&
            latestSubmission.results.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {latestSubmission.results.map((res, idx) => (
                <div
                  key={res.id}
                  className={
                    res.passed
                      ? "bg-[var(--status-success-bg)]/45 px-5 py-3 text-xs"
                      : "bg-[var(--status-danger-bg)]/45 px-5 py-3 text-xs"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {res.passed ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--status-success-fg)]"
                          strokeWidth={2}
                        />
                      ) : (
                        <XCircle
                          className="h-4 w-4 shrink-0 text-[var(--status-danger-fg)]"
                          strokeWidth={2}
                        />
                      )}
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Test #{idx + 1}
                      </span>
                      <Badge tone="neutral">
                        {res.test_case?.is_sample ? "Mẫu" : "Ẩn"}
                      </Badge>
                      <Badge tone={res.passed ? "success" : "danger"}>
                        {res.passed
                          ? `Đúng · ${res.status_description || "Accepted"}`
                          : `Sai · ${res.status_description || "Failed"}`}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 font-mono tabular-nums text-[var(--ink-secondary)]">
                      <span>{res.time ?? "—"} s</span>
                      <span>{res.memory ?? "—"} KB</span>
                      <span className="font-semibold text-[var(--ink-primary)]">
                        +{res.score}đ
                      </span>
                    </div>
                  </div>

                  {res.compile_output || res.stderr || res.stdout ? (
                    <div className="mt-2 space-y-1.5 pl-6">
                      {res.compile_output ? (
                        <pre className="overflow-x-auto rounded-md border border-[var(--status-danger-border)] bg-[var(--surface-raised)] p-2 font-mono text-[11px] text-[var(--status-danger-fg)]">
                          {res.compile_output}
                        </pre>
                      ) : null}
                      {res.stderr ? (
                        <pre className="overflow-x-auto rounded-md border border-[var(--status-danger-border)] bg-[var(--surface-raised)] p-2 font-mono text-[11px] text-[var(--status-danger-fg)]">
                          {res.stderr}
                        </pre>
                      ) : null}
                      {res.stdout ? (
                        <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 font-mono text-[11px] text-[var(--ink-primary)]">
                          Output: {res.stdout}
                        </pre>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-4 text-xs text-[var(--ink-secondary)]">
              Không nhận được chi tiết từng test case từ Judge0 (có thể Judge0
              Sandbox chưa bật hoặc gặp lỗi kết nối).
            </div>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
