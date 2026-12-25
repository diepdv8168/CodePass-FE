"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, PanelHeader, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import { formatCourseStatus, SEMESTER_OPTIONS } from "@/lib/format";
import { adminService } from "@/services/admin.service";
import { courseService } from "@/services/course.service";
import { ApiRequestError, type PaginationMeta } from "@/types/api";
import type { User } from "@/types/auth";
import type { Course, CourseStatus } from "@/types/course";

type CourseView = "active" | "trashed";

const EMPTY_META: PaginationMeta = {
  current_page: 1,
  per_page: 12,
  total: 0,
  total_pages: 1,
};

export default function CoursesPage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");
  const isAdmin = hasRole("admin");

  const [view, setView] = useState<CourseView>("active");
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturers, setLecturers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Student join code
  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);

  // Lecturer/Admin create form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [semester, setSemester] = useState("2026-1");
  const [description, setDescription] = useState("");
  const [lecturerId, setLecturerId] = useState("");
  const [creating, setCreating] = useState(false);

  // Lecturer/Admin quick edit form
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editSemester, setEditSemester] = useState("2026-1");
  const [editStatus, setEditStatus] = useState<CourseStatus>("active");
  const [editDescription, setEditDescription] = useState("");
  const [editLecturerId, setEditLecturerId] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchCourses = useCallback(
    async (opts?: {
      nextView?: CourseView;
      page?: number;
      q?: string;
      status?: string;
      semester?: string;
    }) => {
      const targetView = opts?.nextView ?? view;
      const targetPage = opts?.page ?? 1;
      const qVal = (opts?.q ?? query).trim() || undefined;
      const statusVal = (opts?.status ?? statusFilter) || undefined;
      const semVal = (opts?.semester ?? semesterFilter).trim() || undefined;

      setLoading(true);
      setError(null);
      try {
        const params = {
          q: qVal,
          status: statusVal,
          semester: semVal,
          page: targetPage,
          per_page: 12,
        };
        const res =
          targetView === "trashed"
            ? await courseService.trashed(params)
            : await courseService.list(params);
        setCourses(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Không thể tải danh sách khóa học."
        );
      } finally {
        setLoading(false);
      }
    },
    [view, query, statusFilter, semesterFilter]
  );

  useEffect(() => {
    let active = true;
    courseService
      .list({ page: 1, per_page: 12 })
      .then((res) => {
        if (active) {
          setCourses(res.items);
          setMeta(res.meta);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải danh sách khóa học."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    adminService
      .listUsers({ role: "lecturer", per_page: 100 })
      .then((res) => {
        if (!active) return;
        const available = res.items.filter(
          (u) => !u.locked_at && u.is_active !== false
        );
        setLecturers(available);
        setLecturerId((prev) => prev || (available[0] ? String(available[0].id) : ""));
      })
      .catch(() => {
        // Ignore silent lecturer list error
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSwitchView = (nextView: CourseView) => {
    setView(nextView);
    setFeedback(null);
    void fetchCourses({ nextView, page: 1 });
  };

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    void fetchCourses({ page: 1 });
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setError(null);
    setFeedback(null);
    setJoining(true);
    try {
      const res = await courseService.joinByCode(inviteCode.trim());
      setFeedback(res.message);
      setInviteCode("");
      await fetchCourses({ page: 1 });
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Mã mời không hợp lệ."
      );
    } finally {
      setJoining(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (isAdmin && !lecturerId) {
      setError("Vui lòng chọn giảng viên phụ trách khóa học.");
      return;
    }
    setError(null);
    setFeedback(null);
    setCreating(true);
    try {
      const res = await courseService.create({
        name: name.trim(),
        code: code.trim(),
        semester: semester.trim(),
        description: description.trim() || null,
        ...(isAdmin && lecturerId ? { lecturer_id: Number(lecturerId) } : {}),
      });
      setFeedback(res.message);
      setName("");
      setCode("");
      setDescription("");
      setShowCreate(false);
      setView("active");
      await fetchCourses({ nextView: "active", page: 1 });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tạo khóa học mới."
      );
    } finally {
      setCreating(false);
    }
  };

  const startEditCourse = (course: Course) => {
    setShowCreate(false);
    setError(null);
    setFeedback(null);
    setEditingCourse(course);
    setEditName(course.name);
    setEditCode(course.code);
    setEditSemester(course.semester);
    setEditStatus(course.status);
    setEditDescription(course.description ?? "");
    setEditLecturerId(String(course.lecturer?.id ?? course.user_id ?? ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    setError(null);
    setFeedback(null);
    setSavingEdit(true);
    try {
      const res = await courseService.update(editingCourse.id, {
        name: editName.trim(),
        code: editCode.trim(),
        semester: editSemester.trim(),
        status: editStatus,
        description: editDescription.trim() || null,
        ...(isAdmin && editLecturerId
          ? { lecturer_id: Number(editLecturerId) }
          : {}),
      });
      setFeedback(res.message);
      setEditingCourse(null);
      await fetchCourses({ page: meta.current_page });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật khóa học."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (course: Course) => {
    const nextStatus: CourseStatus =
      course.status === "active" ? "archived" : "active";
    setBusyId(course.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await courseService.update(course.id, { status: nextStatus });
      setFeedback(res.message);
      setCourses((prev) =>
        prev.map((item) =>
          item.id === course.id ? { ...item, ...res.course, status: nextStatus } : item
        )
      );
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật trạng thái khóa học."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSoftDelete = async (course: Course) => {
    if (
      !window.confirm(
        `Chuyển khóa học "${course.name}" (${course.code}) vào thùng rác?`
      )
    ) {
      return;
    }
    setBusyId(course.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await courseService.remove(course.id);
      setFeedback(res.message);
      await fetchCourses({ page: meta.current_page });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể xóa khóa học."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (course: Course) => {
    setBusyId(course.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await courseService.restore(course.id);
      setFeedback(res.message);
      await fetchCourses({ nextView: "trashed", page: meta.current_page });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể khôi phục khóa học."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            {isStaff ? "Khóa học" : "Lớp học của tôi"}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {isStaff
              ? "Quản lý lớp học phần, sinh viên, mã mời và thùng rác khóa học."
              : "Chọn lớp học để xem bài tập và tài liệu môn học, hoặc nhập mã mời để vào lớp mới."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isStaff ? (
            <SegmentedTabs<CourseView>
              value={view}
              onChange={handleSwitchView}
              options={[
                { value: "active", label: "Đang quản lý" },
                { value: "trashed", label: "Thùng rác" },
              ]}
            />
          ) : null}

          {isStaff && !showCreate ? (
            <Button
              onClick={() => {
                setEditingCourse(null);
                setShowCreate(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Tạo khóa học
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}
      {feedback ? <AlertBanner tone="success" message={feedback} /> : null}

      {!isStaff ? (
        <Panel className="p-4">
          <form
            onSubmit={handleJoin}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="join-code"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Tham gia lớp học bằng mã mời
              </label>
              <Input
                id="join-code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Mã mời"
                className="mt-1 font-mono uppercase"
              />
            </div>
            <Button type="submit" loading={joining}>
              Tham gia lớp
            </Button>
          </form>
        </Panel>
      ) : null}

      {isStaff && showCreate ? (
        <Panel>
          <PanelHeader
            title="Tạo khóa học mới"
            description="Mã khóa học sẽ tự động chuẩn hóa in hoa và không được trùng lặp."
            actions={
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Đóng biểu mẫu tạo khóa học"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            }
          />
          <form onSubmit={handleCreate} className="space-y-4 p-5">
            {isAdmin ? (
              <>
                <div className="grid gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label className="block text-sm font-medium text-[var(--ink-primary)]">
                      Tên khóa học
                    </label>
                    <Input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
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
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Mã khóa học"
                      className="mt-1.5 font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="block text-sm font-medium text-[var(--ink-primary)]">
                      Học kỳ
                    </label>
                    <Select
                      required
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="mt-1.5"
                    >
                      {SEMESTER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="sm:col-span-7">
                    <label className="block text-sm font-medium text-[var(--ink-primary)]">
                      Giảng viên phụ trách
                    </label>
                    <Select
                      required
                      value={lecturerId}
                      onChange={(e) => setLecturerId(e.target.value)}
                      className="mt-1.5"
                    >
                      <option value="">Chọn giảng viên phụ trách...</option>
                      {lecturers.map((lec) => (
                        <option key={lec.id} value={lec.id}>
                          {lec.name} ({lec.email})
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </>
            ) : (
              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Tên khóa học
                  </label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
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
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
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
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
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
            )}

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Mô tả (tùy chọn)
              </label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả môn học..."
                className="mt-1.5"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowCreate(false)}
              >
                Hủy
              </Button>
              <Button type="submit" loading={creating}>
                Lưu khóa học
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {isStaff && editingCourse ? (
        <Panel>
          <PanelHeader
            title={`Chỉnh sửa khóa học · ${editingCourse.code}`}
            description="Cập nhật thông tin lớp học phần, trạng thái hoặc giảng viên phụ trách."
            actions={
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                aria-label="Đóng biểu mẫu chỉnh sửa khóa học"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            }
          />
          <form onSubmit={handleUpdateCourse} className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Tên khóa học
                </label>
                <Input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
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
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  placeholder="Mã khóa học"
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
                  onChange={(e) => setEditSemester(e.target.value)}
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
                  onChange={(e) =>
                    setEditStatus(e.target.value as CourseStatus)
                  }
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
                    onChange={(e) => setEditLecturerId(e.target.value)}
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
                Mô tả (tùy chọn)
              </label>
              <Textarea
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Mô tả môn học..."
                className="mt-1.5"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditingCourse(null)}
              >
                Hủy
              </Button>
              <Button type="submit" loading={savingEdit}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel>
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <form
            onSubmit={handleFilter}
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm khóa học..."
                className="pl-9"
              />
            </div>

            <Select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="sm:w-56 shrink-0"
            >
              <option value="">Tất cả học kỳ</option>
              {SEMESTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="sm:w-44 shrink-0"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang mở</option>
              <option value="archived">Lưu trữ</option>
            </Select>

            <Button type="submit" variant="secondary" className="shrink-0">
              Lọc
            </Button>
          </form>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : courses.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BookOpen className="h-5 w-5" strokeWidth={1.75} />}
              title={
                view === "trashed"
                  ? "Thùng rác khóa học đang trống"
                  : "Không tìm thấy khóa học"
              }
              description={
                view === "trashed"
                  ? "Các khóa học bị xóa mềm sẽ xuất hiện tại đây để bạn có thể khôi phục."
                  : "Thử thay đổi bộ lọc hoặc tạo / tham gia khóa học mới."
              }
            />
          </div>
        ) : !isStaff ? (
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
                      <Badge
                        tone={course.status === "active" ? "success" : "neutral"}
                      >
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
              onPageChange={(page) => void fetchCourses({ page })}
            />
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="w-24 px-4 py-3">Mã lớp</th>
                    <th className="px-4 py-3">Tên khóa học</th>
                    <th className="w-24 px-3 py-3">Học kỳ</th>
                    <th className="w-36 px-3 py-3">Giảng viên / Sĩ số</th>
                    <th className="w-28 px-3 py-3 text-center">Trạng thái</th>
                    {isStaff ? (
                      <th className="w-32 px-4 py-3 text-right">Thao tác</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {courses.map((course) => (
                    <tr
                      key={course.id}
                      role={view === "active" ? "link" : undefined}
                      tabIndex={view === "active" ? 0 : undefined}
                      onClick={() => {
                        if (view === "active") {
                          router.push(`/courses/${course.id}`);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (
                          view === "active" &&
                          (e.key === "Enter" || e.key === " ")
                        ) {
                          e.preventDefault();
                          router.push(`/courses/${course.id}`);
                        }
                      }}
                      className={
                        view === "active"
                          ? "cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-solid)]"
                          : "hover:bg-[var(--surface-sunken)]/35 transition-colors"
                      }
                    >
                      <td className="px-4 py-3.5 align-middle truncate font-mono text-xs font-semibold text-[var(--accent-solid)]">
                        {course.code}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <span className="block truncate font-medium text-[var(--ink-primary)]">
                          {course.name}
                        </span>
                        {course.description ? (
                          <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                            {course.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3.5 align-middle whitespace-nowrap font-mono text-xs text-[var(--ink-secondary)]">
                        {course.semester}
                      </td>
                      <td className="px-3 py-3.5 align-middle truncate text-xs text-[var(--ink-secondary)]">
                        {course.lecturer?.name
                          ? course.lecturer.name
                          : course.students_count !== undefined
                            ? `${course.students_count} sinh viên`
                            : "—"}
                      </td>
                      <td className="px-3 py-3.5 align-middle text-center whitespace-nowrap">
                        {(() => {
                          const st = formatCourseStatus(course.status);
                          return <Badge tone={st.tone}>{st.label}</Badge>;
                        })()}
                      </td>
                      {isStaff ? (
                        <td
                          className="px-4 py-3.5 align-middle text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {view === "trashed" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={busyId === course.id}
                              onClick={() => handleRestore(course)}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Khôi phục
                            </Button>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 px-0"
                                loading={busyId === course.id}
                                onClick={() => handleToggleStatus(course)}
                                title={
                                  course.status === "active"
                                    ? "Chuyển sang Lưu trữ"
                                    : "Mở lại khóa học"
                                }
                                aria-label={
                                  course.status === "active"
                                    ? `Chuyển khóa học ${course.name} sang lưu trữ`
                                    : `Mở lại khóa học ${course.name}`
                                }
                              >
                                {course.status === "active" ? (
                                  <Archive className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success-fg)]" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 px-0"
                                onClick={() => startEditCourse(course)}
                                title="Chỉnh sửa khóa học"
                                aria-label={`Chỉnh sửa khóa học ${course.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 px-0"
                                loading={busyId === course.id}
                                onClick={() => handleSoftDelete(course)}
                                title="Chuyển vào thùng rác"
                                aria-label={`Xóa khóa học ${course.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-[var(--status-danger-fg)]" />
                              </Button>
                            </div>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              meta={meta}
              loading={loading}
              onPageChange={(page) => void fetchCourses({ page })}
            />
          </>
        )}
      </Panel>
    </div>
  );
}
