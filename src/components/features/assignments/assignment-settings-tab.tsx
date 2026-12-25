"use client";

import type { ChangeEvent, FormEvent } from "react";
import {
  ExternalLink,
  Loader2,
  Paperclip,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { AssignmentStatus } from "@/types/assignment";
import type { Judge0Language } from "@/types/submission";
import type { UploadedFileMeta } from "@/types/upload";

interface AssignmentSettingsTabProps {
  languages: Judge0Language[];
  editTitle: string;
  editDescription: string;
  editLangId: string;
  editMaxScore: string;
  editTimeLimit: string;
  editMemoryLimit: string;
  editMaxSubs: string;
  editStartTime: string;
  editEndTime: string;
  editStatus: AssignmentStatus;
  editPlagiarism: boolean;
  uploadingFiles: boolean;
  uploadedAttachments: UploadedFileMeta[];
  savingSettings: boolean;
  deletingAssignment: boolean;
  onTitleChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onLangIdChange: (v: string) => void;
  onMaxScoreChange: (v: string) => void;
  onTimeLimitChange: (v: string) => void;
  onMemoryLimitChange: (v: string) => void;
  onMaxSubsChange: (v: string) => void;
  onStartTimeChange: (v: string) => void;
  onEndTimeChange: (v: string) => void;
  onStatusChange: (v: AssignmentStatus) => void;
  onPlagiarismChange: (v: boolean) => void;
  onUploadAttachments: (e: ChangeEvent<HTMLInputElement>) => void;
  onInsertAttachments: (files: UploadedFileMeta[]) => void;
  onSave: (e: FormEvent) => void;
  onDelete: () => void;
}

export function AssignmentSettingsTab({
  languages,
  editTitle,
  editDescription,
  editLangId,
  editMaxScore,
  editTimeLimit,
  editMemoryLimit,
  editMaxSubs,
  editStartTime,
  editEndTime,
  editStatus,
  editPlagiarism,
  uploadingFiles,
  uploadedAttachments,
  savingSettings,
  deletingAssignment,
  onTitleChange,
  onDescriptionChange,
  onLangIdChange,
  onMaxScoreChange,
  onTimeLimitChange,
  onMemoryLimitChange,
  onMaxSubsChange,
  onStartTimeChange,
  onEndTimeChange,
  onStatusChange,
  onPlagiarismChange,
  onUploadAttachments,
  onInsertAttachments,
  onSave,
  onDelete,
}: AssignmentSettingsTabProps) {
  return (
    <Panel>
      <PanelHeader title="Cập nhật bài tập" />
      <form onSubmit={onSave} className="space-y-4 p-5">
        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Tiêu đề
          </label>
          <Input
            required
            value={editTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            className="mt-1.5"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Mô tả đề bài
          </label>
          <Textarea
            required
            rows={4}
            value={editDescription}
            onChange={(e) => onDescriptionChange(e.target.value)}
            className="mt-1.5"
          />
        </div>

        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)]">
                <Paperclip className="h-4 w-4 text-[var(--ink-secondary)]" />
                <span>Tài liệu đính kèm</span>
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Tối đa 10 tệp/lần (ảnh, PDF, TXT, ZIP — mỗi tệp ≤ 5MB).
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-sunken)]">
              {uploadingFiles ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploadingFiles ? "Đang tải..." : "Tải nhiều tệp"}</span>
              <input
                type="file"
                multiple
                accept=".jpeg,.jpg,.png,.gif,.webp,.svg,.pdf,.txt,.zip"
                disabled={uploadingFiles}
                onChange={onUploadAttachments}
                className="sr-only"
              />
            </label>
          </div>

          {uploadedAttachments.length > 0 ? (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  Đã tải lên ({uploadedAttachments.length} tệp)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => onInsertAttachments(uploadedAttachments)}
                >
                  Chèn tất cả vào mô tả
                </Button>
              </div>
              <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
                {uploadedAttachments.map((file) => (
                  <li
                    key={`${file.path}-${file.url}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[var(--accent-solid)] hover:underline"
                    >
                      <span className="truncate">{file.original_name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                        {Math.max(1, Math.round(file.size / 1024))} KB
                      </span>
                      <button
                        type="button"
                        onClick={() => onInsertAttachments([file])}
                        className="font-medium text-[var(--ink-primary)] hover:text-[var(--accent-solid)] cursor-pointer"
                      >
                        Chèn vào mô tả
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Ngôn ngữ chấm
            </label>
            <Select
              value={editLangId}
              onChange={(e) => onLangIdChange(e.target.value)}
              className="mt-1.5"
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Trạng thái
            </label>
            <Select
              value={editStatus}
              onChange={(e) =>
                onStatusChange(e.target.value as AssignmentStatus)
              }
              className="mt-1.5"
            >
              <option value="published">Đã phát hành</option>
              <option value="draft">Bản nháp</option>
              <option value="closed">Đã đóng</option>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Bắt đầu mở
            </label>
            <Input
              type="datetime-local"
              required
              value={editStartTime}
              onChange={(e) => onStartTimeChange(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Hạn nộp
            </label>
            <Input
              type="datetime-local"
              required
              value={editEndTime}
              onChange={(e) => onEndTimeChange(e.target.value)}
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Điểm tối đa
            </label>
            <Input
              type="number"
              min={1}
              value={editMaxScore}
              onChange={(e) => onMaxScoreChange(e.target.value)}
              className="mt-1.5 font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Lượt nộp tối đa
            </label>
            <Input
              type="number"
              min={1}
              value={editMaxSubs}
              onChange={(e) => onMaxSubsChange(e.target.value)}
              placeholder="Không giới hạn"
              className="mt-1.5 font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Time limit (ms)
            </label>
            <Input
              type="number"
              min={100}
              value={editTimeLimit}
              onChange={(e) => onTimeLimitChange(e.target.value)}
              className="mt-1.5 font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Memory limit (KB)
            </label>
            <Input
              type="number"
              min={1024}
              value={editMemoryLimit}
              onChange={(e) => onMemoryLimitChange(e.target.value)}
              className="mt-1.5 font-mono tabular-nums"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={editPlagiarism}
            onChange={(e) => onPlagiarismChange(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
          />
          <span>Bật kiểm tra tương đồng mã nguồn</span>
        </label>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
          <Button
            type="button"
            variant="danger"
            loading={deletingAssignment}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" />
            Xóa mềm bài tập
          </Button>
          <Button type="submit" loading={savingSettings}>
            Lưu cập nhật
          </Button>
        </div>
      </form>
    </Panel>
  );
}
