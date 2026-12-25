"use client";

import type { FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { AssignmentStatus } from "@/types/assignment";
import type { Course } from "@/types/course";
import type { Judge0Language } from "@/types/submission";

export interface AssignmentCreateValues {
  courseId: string;
  title: string;
  description: string;
  languageId: string;
  maxScore: string;
  timeLimit: string;
  memoryLimit: string;
  maxSubmissions: string;
  startTime: string;
  endTime: string;
  status: AssignmentStatus;
  plagiarismCheck: boolean;
}

interface AssignmentCreateFormProps {
  courses: Course[];
  languages: Judge0Language[];
  values: AssignmentCreateValues;
  creating: boolean;
  onChange: (patch: Partial<AssignmentCreateValues>) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function AssignmentCreateForm({
  courses,
  languages,
  values,
  creating,
  onChange,
  onSubmit,
  onClose,
}: AssignmentCreateFormProps) {
  return (
    <Panel>
      <PanelHeader
        title="Tạo bài tập lập trình mới"
        description="Mỗi bài tập gắn cố định một ngôn ngữ lập trình chấm điểm qua Judge0."
        actions={
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu tạo bài tập"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        }
      />
      <form onSubmit={onSubmit} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Khóa học
            </label>
            <Select
              required
              value={values.courseId}
              onChange={(e) => onChange({ courseId: e.target.value })}
              className="mt-1.5"
            >
              <option value="">Chọn khóa học...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name} ({c.semester})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Ngôn ngữ lập trình (Judge0)
            </label>
            <Select
              required
              value={values.languageId}
              onChange={(e) => onChange({ languageId: e.target.value })}
              className="mt-1.5"
            >
              {languages.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Tiêu đề bài tập
          </label>
          <Input
            required
            value={values.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Tiêu đề bài tập"
            className="mt-1.5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Mô tả đề bài (Input / Output / Ràng buộc)
          </label>
          <Textarea
            required
            rows={4}
            value={values.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Nội dung đề bài..."
            className="mt-1.5"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Điểm tối đa
            </label>
            <Input
              type="number"
              min={1}
              value={values.maxScore}
              onChange={(e) => onChange({ maxScore: e.target.value })}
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
              value={values.timeLimit}
              onChange={(e) => onChange({ timeLimit: e.target.value })}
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
              value={values.memoryLimit}
              onChange={(e) => onChange({ memoryLimit: e.target.value })}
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
              value={values.maxSubmissions}
              onChange={(e) => onChange({ maxSubmissions: e.target.value })}
              placeholder="Không giới hạn"
              className="mt-1.5 font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Bắt đầu mở
            </label>
            <Input
              type="datetime-local"
              required
              value={values.startTime}
              onChange={(e) => onChange({ startTime: e.target.value })}
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Hạn nộp (Deadline)
            </label>
            <Input
              type="datetime-local"
              required
              value={values.endTime}
              onChange={(e) => onChange({ endTime: e.target.value })}
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Trạng thái
            </label>
            <Select
              value={values.status}
              onChange={(e) =>
                onChange({ status: e.target.value as AssignmentStatus })
              }
              className="mt-1.5"
            >
              <option value="published">Đã phát hành</option>
              <option value="draft">Bản nháp</option>
              <option value="closed">Đã đóng</option>
            </Select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={values.plagiarismCheck}
            onChange={(e) => onChange({ plagiarismCheck: e.target.checked })}
            className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
          />
          <span>Bật kiểm tra tương đồng mã nguồn (plagiarism check)</span>
        </label>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={creating}>
            Lưu bài tập
          </Button>
        </div>
      </form>
    </Panel>
  );
}
