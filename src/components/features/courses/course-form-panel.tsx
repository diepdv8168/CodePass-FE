"use client";

import type { FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SEMESTER_OPTIONS } from "@/lib/format";
import type { User } from "@/types/auth";
import type { CourseStatus } from "@/types/course";

export interface CourseFormValues {
  name: string;
  code: string;
  semester: string;
  description: string;
  status?: CourseStatus;
  lecturerId: string;
}

interface CourseFormPanelProps {
  mode: "create" | "edit";
  courseCodeLabel?: string;
  isAdmin: boolean;
  lecturers: User[];
  values: CourseFormValues;
  saving: boolean;
  onChange: (patch: Partial<CourseFormValues>) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function CourseFormPanel({
  mode,
  courseCodeLabel,
  isAdmin,
  lecturers,
  values,
  saving,
  onChange,
  onSubmit,
  onClose,
}: CourseFormPanelProps) {
  const isEdit = mode === "edit";

  return (
    <Panel>
      <PanelHeader
        title={
          isEdit
            ? `Chỉnh sửa khóa học${courseCodeLabel ? ` · ${courseCodeLabel}` : ""}`
            : "Tạo khóa học mới"
        }
        description={
          isEdit
            ? "Cập nhật thông tin lớp học phần, trạng thái hoặc giảng viên phụ trách."
            : "Mã khóa học sẽ tự động chuẩn hóa in hoa và không được trùng lặp."
        }
        actions={
          <button
            type="button"
            onClick={onClose}
            aria-label={
              isEdit
                ? "Đóng biểu mẫu chỉnh sửa khóa học"
                : "Đóng biểu mẫu tạo khóa học"
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        }
      />
      <form onSubmit={onSubmit} className="space-y-4 p-5">
        {!isEdit && !isAdmin ? (
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Tên khóa học
              </label>
              <Input
                required
                value={values.name}
                onChange={(e) => onChange({ name: e.target.value })}
                placeholder="Tên khóa học"
                className="mt-1.5"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Mã khóa học
              </label>
              <Input
                required
                maxLength={20}
                value={values.code}
                onChange={(e) => onChange({ code: e.target.value })}
                placeholder="Mã khóa học"
                className="mt-1.5 font-mono uppercase"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Học kỳ
              </label>
              <Select
                required
                value={values.semester}
                onChange={(e) => onChange({ semester: e.target.value })}
                className="mt-1.5"
              >
                {SEMESTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Tên khóa học
                </label>
                <Input
                  required
                  value={values.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="Tên khóa học"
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
                  value={values.code}
                  onChange={(e) => onChange({ code: e.target.value })}
                  placeholder="Mã khóa học"
                  className="mt-1.5 font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              <div
                className={
                  isEdit
                    ? isAdmin
                      ? "sm:col-span-4"
                      : "sm:col-span-6"
                    : "sm:col-span-5"
                }
              >
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Học kỳ
                </label>
                <Select
                  required
                  value={values.semester}
                  onChange={(e) => onChange({ semester: e.target.value })}
                  className="mt-1.5"
                >
                  {values.semester &&
                  !SEMESTER_OPTIONS.some((o) => o.value === values.semester) ? (
                    <option value={values.semester}>{values.semester}</option>
                  ) : null}
                  {SEMESTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              {isEdit ? (
                <div className={isAdmin ? "sm:col-span-3" : "sm:col-span-6"}>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Trạng thái
                  </label>
                  <Select
                    value={values.status ?? "active"}
                    onChange={(e) =>
                      onChange({ status: e.target.value as CourseStatus })
                    }
                    className="mt-1.5"
                  >
                    <option value="active">Đang mở</option>
                    <option value="archived">Lưu trữ</option>
                  </Select>
                </div>
              ) : null}

              {isAdmin ? (
                <div className={isEdit ? "sm:col-span-5" : "sm:col-span-7"}>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Giảng viên phụ trách
                  </label>
                  <Select
                    required={!isEdit}
                    value={values.lecturerId}
                    onChange={(e) => onChange({ lecturerId: e.target.value })}
                    className="mt-1.5"
                  >
                    <option value="">
                      {isEdit
                        ? "Giữ nguyên giảng viên hiện tại"
                        : "Chọn giảng viên phụ trách..."}
                    </option>
                    {lecturers.map((lec) => (
                      <option key={lec.id} value={lec.id}>
                        {lec.name} ({lec.email})
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-[var(--ink-primary)]">
            Mô tả (tùy chọn)
          </label>
          <Textarea
            rows={2}
            value={values.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Mô tả môn học..."
            className="mt-1.5"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Lưu thay đổi" : "Lưu khóa học"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
