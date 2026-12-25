"use client";

import type { FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SEMESTER_OPTIONS } from "@/lib/format";
import type { User } from "@/types/auth";

interface CourseSettingsTabProps {
  isAdmin: boolean;
  lecturers: User[];
  editName: string;
  editCode: string;
  editSemester: string;
  editStatus: string;
  editDescription: string;
  editLecturerId: string;
  saving: boolean;
  deleting: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onSemesterChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onLecturerIdChange: (v: string) => void;
  onSave: (e: FormEvent) => void;
  onDelete: () => void;
}

export function CourseSettingsTab({
  isAdmin,
  lecturers,
  editName,
  editCode,
  editSemester,
  editStatus,
  editDescription,
  editLecturerId,
  saving,
  deleting,
  onNameChange,
  onCodeChange,
  onSemesterChange,
  onStatusChange,
  onDescriptionChange,
  onLecturerIdChange,
  onSave,
  onDelete,
}: CourseSettingsTabProps) {
  return (
    <Panel>
      <PanelHeader
        title="Cài đặt khóa học"
        description="Cập nhật thông tin lớp học phần hoặc chuyển vào thùng rác."
      />
      <form onSubmit={onSave} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Tên khóa học
            </label>
            <Input
              required
              value={editName}
              onChange={(e) => onNameChange(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Mã khóa học
            </label>
            <Input
              required
              maxLength={20}
              value={editCode}
              onChange={(e) => onCodeChange(e.target.value)}
              className="mt-1.5 font-mono uppercase"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-12">
          <div className={isAdmin ? "sm:col-span-4" : "sm:col-span-6"}>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Học kỳ
            </label>
            <Select
              required
              value={editSemester}
              onChange={(e) => onSemesterChange(e.target.value)}
              className="mt-1.5"
            >
              {editSemester &&
              !SEMESTER_OPTIONS.some((o) => o.value === editSemester) ? (
                <option value={editSemester}>{editSemester}</option>
              ) : null}
              {SEMESTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
          <div className={isAdmin ? "sm:col-span-3" : "sm:col-span-6"}>
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              Trạng thái
            </label>
            <Select
              value={editStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className="mt-1.5"
            >
              <option value="active">Đang mở</option>
              <option value="archived">Lưu trữ</option>
            </Select>
          </div>
          {isAdmin ? (
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Giảng viên phụ trách
              </label>
              <Select
                value={editLecturerId}
                onChange={(e) => onLecturerIdChange(e.target.value)}
                className="mt-1.5"
              >
                <option value="">Giữ nguyên giảng viên hiện tại</option>
                {lecturers.map((lec) => (
                  <option key={lec.id} value={lec.id}>
                    {lec.name} ({lec.email})
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Mô tả
          </label>
          <Textarea
            rows={3}
            value={editDescription}
            onChange={(e) => onDescriptionChange(e.target.value)}
            className="mt-1.5"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button
            type="button"
            variant="danger"
            loading={deleting}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            Chuyển vào thùng rác
          </Button>
          <Button type="submit" loading={saving}>
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Panel>
  );
}
