"use client";

import type { FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { TestCase } from "@/types/assignment";

interface AssignmentTestCasesTabProps {
  testCases: TestCase[];
  editingTcId: number | null;
  tcInput: string;
  tcExpected: string;
  tcScore: string;
  tcOrder: string;
  tcIsSample: boolean;
  savingTc: boolean;
  loadingTcDetail: boolean;
  onInputChange: (v: string) => void;
  onExpectedChange: (v: string) => void;
  onScoreChange: (v: string) => void;
  onOrderChange: (v: string) => void;
  onSampleChange: (v: boolean) => void;
  onSave: (e: FormEvent) => void;
  onReset: () => void;
  onEdit: (tc: TestCase) => void;
  onDelete: (tc: TestCase) => void;
}

export function AssignmentTestCasesTab({
  testCases,
  editingTcId,
  tcInput,
  tcExpected,
  tcScore,
  tcOrder,
  tcIsSample,
  savingTc,
  loadingTcDetail,
  onInputChange,
  onExpectedChange,
  onScoreChange,
  onOrderChange,
  onSampleChange,
  onSave,
  onReset,
  onEdit,
  onDelete,
}: AssignmentTestCasesTabProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5">
        <Panel>
          <PanelHeader
            title={editingTcId ? "Chỉnh sửa Test Case" : "Thêm Test Case mới"}
            description={
              loadingTcDetail
                ? "Đang đồng bộ dữ liệu mới nhất từ máy chủ..."
                : undefined
            }
            actions={
              editingTcId ? (
                <button
                  type="button"
                  onClick={onReset}
                  aria-label="Đóng chỉnh sửa test case"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              ) : null
            }
          />
          <form onSubmit={onSave} className="space-y-3 p-4">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-primary)]">
                Input (stdin)
              </label>
              <Textarea
                required
                rows={3}
                value={tcInput}
                onChange={(e) => onInputChange(e.target.value)}
                placeholder="3 5"
                className="mt-1 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-primary)]">
                Expected Output (stdout)
              </label>
              <Textarea
                required
                rows={3}
                value={tcExpected}
                onChange={(e) => onExpectedChange(e.target.value)}
                placeholder="8"
                className="mt-1 font-mono text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-primary)]">
                  Điểm
                </label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={tcScore}
                  onChange={(e) => onScoreChange(e.target.value)}
                  className="mt-1 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-primary)]">
                  Thứ tự
                </label>
                <Input
                  type="number"
                  min={1}
                  value={tcOrder}
                  onChange={(e) => onOrderChange(e.target.value)}
                  className="mt-1 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={tcIsSample}
                onChange={(e) => onSampleChange(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
              />
              <span>Hiển thị công khai làm Test mẫu cho sinh viên</span>
            </label>
            <Button type="submit" size="sm" loading={savingTc}>
              <Plus className="h-3.5 w-3.5" />
              {editingTcId ? "Cập nhật Test Case" : "Thêm Test Case"}
            </Button>
          </form>
        </Panel>
      </div>

      <div className="lg:col-span-7">
        <Panel>
          <PanelHeader
            title="Danh sách Test Cases"
            description={`Tổng ${testCases.length} test case (tổng điểm: ${testCases.reduce((s, t) => s + t.score, 0)})`}
          />
          {testCases.length === 0 ? (
            <p className="p-5 text-sm text-[var(--ink-secondary)]">
              Chưa có test case nào. Sinh viên chỉ nộp được bài khi có ít nhất 1
              test case.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {testCases.map((tc) => (
                <div key={tc.id} className="space-y-2 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[var(--ink-primary)]">
                        #{tc.order}
                      </span>
                      <Badge tone={tc.is_sample ? "accent" : "neutral"}>
                        {tc.is_sample ? "Mẫu" : "Ẩn"}
                      </Badge>
                      <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                        {tc.score} điểm
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 px-0"
                        onClick={() => onEdit(tc)}
                        aria-label={`Sửa test case ${tc.order}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 px-0"
                        onClick={() => onDelete(tc)}
                        aria-label={`Xóa test case ${tc.order}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--status-danger-fg)]" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <pre className="overflow-x-auto rounded border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-2 font-mono">
                      {tc.input}
                    </pre>
                    <pre className="overflow-x-auto rounded border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-2 font-mono">
                      {tc.expected_output}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
