"use client";

import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import type { PaginationMeta } from "@/types/api";
import type { Course } from "@/types/course";

interface CourseStudentGridProps {
  courses: Course[];
  meta: PaginationMeta;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export function CourseStudentGrid({
  courses,
  meta,
  loading,
  onPageChange,
}: CourseStudentGridProps) {
  return (
    <>
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <Link
            key={course.id}
            href={`/courses/${course.id}`}
            className="card-interactive group flex flex-col justify-between gap-4 rounded-xl p-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[var(--accent-tint)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-solid)]">
                  {course.code}
                </span>
                <Badge tone={course.status === "active" ? "success" : "neutral"}>
                  {course.status === "active" ? "Đang học" : "Lưu trữ"}
                </Badge>
              </div>

              <div>
                <h3 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)] transition-colors">
                  {course.name}
                </h3>
                {course.description ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {course.description}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                <span className="truncate">
                  {course.lecturer?.name || "Giảng viên phụ trách"}
                </span>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {course.semester}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {course.students_count !== undefined
                    ? `${course.students_count} sinh viên`
                    : "Lớp học phần"}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-solid)]">
                  Vào lớp
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <Pagination
        meta={meta}
        loading={loading}
        itemLabel="lớp học"
        onPageChange={onPageChange}
      />
    </>
  );
}
