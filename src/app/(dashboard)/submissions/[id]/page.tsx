"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, CheckCircle2, Copy, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, Skeleton } from "@/components/ui/feedback";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime, formatSubmissionStatus } from "@/lib/format";
import { submissionService } from "@/services/submission.service";
import { ApiRequestError } from "@/types/api";
import type { Submission } from "@/types/submission";

export default function SubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await submissionService.get(params.id);
        if (active) setSubmission(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải chi tiết bài nộp."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleCopy = async () => {
    if (!submission?.source_code) return;
    try {
      await navigator.clipboard.writeText(submission.source_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const backLabel = isStaff ? "Danh sách bài nộp" : "Lịch sử làm bài";

  if (!submission) {
    return (
      <div className="space-y-4">
        <Link
          href="/submissions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          {backLabel}
        </Link>
        <AlertBanner
          tone="danger"
          message={error || "Không tìm thấy bài nộp."}
        />
      </div>
    );
  }

  const statusMeta = formatSubmissionStatus(submission.overall_status);
  const codeLines = submission.source_code.split("\n");

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/submissions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          {backLabel}
        </Link>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                {submission.assignment?.title || "Chi tiết bài nộp"}
              </h1>
              <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              <Link
                href={`/assignments/${submission.assignment_id}`}
                className="font-medium text-[var(--accent-solid)] hover:underline"
              >
                Mở lại đề bài
              </Link>
              {submission.assignment?.language_name
                ? ` · ${submission.assignment.language_name}`
                : ""}{" "}
              · Nộp lúc{" "}
              <span className="tabular-nums">
                {formatDateTime(submission.submitted_at)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm">
            <div>
              <p className="text-[11px] text-[var(--ink-muted)]">Điểm đạt</p>
              <p className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                {submission.total_score}
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--border-subtle)]" />
            <div>
              <p className="text-[11px] text-[var(--ink-muted)]">Test pass</p>
              <p className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                {submission.passed_count}/{submission.total_count}
              </p>
            </div>
          </div>
        </div>
      </div>

      <Panel>
        <PanelHeader
          title={`Kết quả từng Test Case (${submission.passed_count} đúng · ${Math.max(
            0,
            (submission.results?.length ?? submission.total_count) -
              submission.passed_count
          )} sai / ${submission.results?.length ?? submission.total_count} test)`}
          description="Hiển thị toàn bộ test case, đánh dấu rõ từng test Đúng hoặc Sai (test ẩn tự động che input/output với sinh viên)."
        />
        {!submission.results || submission.results.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ink-secondary)]">
            Chưa có chi tiết test case (bài đang trong hàng đợi chấm hoặc chưa
            phát sinh kết quả).
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {submission.results.map((res, idx) => (
              <div
                key={res.id}
                className={
                  res.passed
                    ? "bg-[var(--status-success-bg)]/45 px-5 py-3.5 text-sm"
                    : "bg-[var(--status-danger-bg)]/45 px-5 py-3.5 text-sm"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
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

                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                    <span>{res.time ?? "—"} s</span>
                    <span>{res.memory ?? "—"} KB</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      +{res.score}đ
                    </span>
                  </div>
                </div>

                {res.compile_output || res.stderr || res.stdout ? (
                  <div className="mt-2.5 space-y-2 pl-6">
                    {res.compile_output ? (
                      <pre className="overflow-x-auto rounded-lg border border-[var(--status-danger-border)] bg-[var(--surface-raised)] p-2.5 font-mono text-xs text-[var(--status-danger-fg)]">
                        {res.compile_output}
                      </pre>
                    ) : null}
                    {res.stderr ? (
                      <pre className="overflow-x-auto rounded-lg border border-[var(--status-danger-border)] bg-[var(--surface-raised)] p-2.5 font-mono text-xs text-[var(--status-danger-fg)]">
                        {res.stderr}
                      </pre>
                    ) : null}
                    {res.stdout ? (
                      <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2.5 font-mono text-xs text-[var(--ink-primary)]">
                        {res.stdout}
                      </pre>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="surface-code rounded-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-code)] bg-[var(--surface-code-chrome)] px-4 py-2.5 text-xs">
          <span className="font-medium text-[var(--ink-on-code)]">
            Mã nguồn đã nộp
            {submission.assignment?.language_name
              ? ` · ${submission.assignment.language_name}`
              : ""}
          </span>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Sao chép
              </>
            )}
          </Button>
        </div>
        <div className="grid grid-cols-[2.75rem_1fr] bg-[var(--surface-code)] font-mono text-xs leading-6">
          <div
            aria-hidden="true"
            className="select-none border-r border-[var(--border-subtle)] bg-[var(--surface-code-gutter)] py-4 pr-2.5 text-right text-[var(--ink-code-muted)] tabular-nums"
          >
            {codeLines.map((_, idx) => (
              <div key={idx + 1}>{idx + 1}</div>
            ))}
          </div>
          <pre className="overflow-x-auto px-4 py-4 text-[var(--ink-on-code)]">
            {submission.source_code}
          </pre>
        </div>
      </div>
    </div>
  );
}
