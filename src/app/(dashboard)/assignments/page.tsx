"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, PanelHeader, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import {
  FALLBACK_JUDGE0_LANGUAGES,
  formatAssignmentStatus,
  formatDateTime,
  toApiDateTime,
  toDateTimeLocalValue,
} from "@/lib/format";
import { assignmentService } from "@/services/assignment.service";
import { courseService } from "@/services/course.service";
import { submissionService } from "@/services/submission.service";
import { ApiRequestError, type PaginationMeta } from "@/types/api";
import type { Assignment, AssignmentStatus } from "@/types/assignment";
import type { Course } from "@/types/course";
import type { Judge0Language, Submission } from "@/types/submission";

type AssignmentView = "active" | "trashed";

const GROUPS_PER_PAGE = 10;

async function fetchAllActiveAssignments(params: {
  q?: string;
  course_id?: number;
  status?: AssignmentStatus;
}) {
  const firstPage = await assignmentService.list({
    ...params,
    page: 1,
    per_page: 100,
  });
  if (firstPage.meta.total_pages <= 1) {
    return firstPage;
  }

  const restPages = await Promise.all(
    Array.from({ length: firstPage.meta.total_pages - 1 }, (_, idx) =>
      assignmentService.list({
        ...params,
        page: idx + 2,
        per_page: 100,
      })
    )
  );
  return {
    items: [firstPage, ...restPages].flatMap((pageRes) => pageRes.items),
    meta: firstPage.meta,
  };
}

const EMPTY_META: PaginationMeta = {
  current_page: 1,
  per_page: 12,
  total: 0,
  total_pages: 1,
};

function defaultStartLocal(): string {
  return toDateTimeLocalValue(new Date().toISOString());
}

function defaultEndLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return toDateTimeLocalValue(d.toISOString());
}

export default function AssignmentsPage() {
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");

  const [view, setView] = useState<AssignmentView>("active");
  const [groupPage, setGroupPage] = useState(1);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [studentSubmissions, setStudentSubmissions] = useState<Submission[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [courses, setCourses] = useState<Course[]>([]);
  const [languages, setLanguages] = useState<Judge0Language[]>(
    FALLBACK_JUDGE0_LANGUAGES
  );

  // Filters
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<AssignmentStatus | "">("");

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [languageId, setLanguageId] = useState(
    String(FALLBACK_JUDGE0_LANGUAGES[0].id)
  );
  const [maxScore, setMaxScore] = useState("100");
  const [timeLimit, setTimeLimit] = useState("2000");
  const [memoryLimit, setMemoryLimit] = useState("128000");
  const [maxSubmissions, setMaxSubmissions] = useState("");
  const [startTime, setStartTime] = useState(defaultStartLocal);
  const [endTime, setEndTime] = useState(defaultEndLocal);
  const [status, setStatus] = useState<AssignmentStatus>("published");
  const [plagiarismCheck, setPlagiarismCheck] = useState(false);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showGroupedByCourse = view === "active";

  const fetchAssignments = useCallback(
    async (opts?: {
      nextView?: AssignmentView;
      page?: number;
      q?: string;
      course_id?: string;
      status?: AssignmentStatus | "";
    }) => {
      const targetView = opts?.nextView ?? view;
      const targetPage = opts?.page ?? 1;
      const qVal = (opts?.q ?? query).trim() || undefined;
      const courseVal = opts?.course_id ?? courseFilter;
      const statusVal = opts?.status ?? statusFilter;

      setLoading(true);
      setError(null);
      try {
        const res =
          targetView === "trashed"
            ? await assignmentService.trashed({
                q: qVal,
                course_id: courseVal ? Number(courseVal) : undefined,
                status: statusVal || undefined,
                page: targetPage,
                per_page: 12,
              })
            : await fetchAllActiveAssignments({
                q: qVal,
                course_id: courseVal ? Number(courseVal) : undefined,
                status: statusVal || undefined,
              });
        setAssignments(res.items);
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Không thể tải danh sách bài tập."
        );
      } finally {
        setLoading(false);
      }
    },
    [view, query, courseFilter, statusFilter]
  );

  useEffect(() => {
    let active = true;
    const sp = new URLSearchParams(window.location.search);
    const shouldCreate = sp.get("create") === "1";
    const initialCourseId = sp.get("course_id") || "";

    Promise.all([
      fetchAllActiveAssignments({}),
      courseService.list({ per_page: 100 }).catch(() => null),
      submissionService.languages().catch(() => []),
      !isStaff
        ? submissionService.list({ per_page: 100 }).catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([assignRes, courseRes, langs, subRes]) => {
        if (!active) return;
        setAssignments(assignRes.items);
        setMeta(assignRes.meta);
        if (subRes) {
          setStudentSubmissions(subRes.items);
        }
        if (courseRes) {
          setCourses(courseRes.items);
          if (initialCourseId) {
            setCourseId(initialCourseId);
          } else if (courseRes.items[0]) {
            setCourseId(String(courseRes.items[0].id));
          }
        }
        if (Array.isArray(langs) && langs.length > 0) {
          setLanguages(langs);
        }
        if (shouldCreate && isStaff) {
          setShowCreate(true);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải danh sách bài tập."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isStaff]);

  const studentProgressMap = useMemo(() => {
    const map = new Map<
      number,
      { bestScore: number; accepted: boolean; attempts: number }
    >();
    for (const sub of studentSubmissions) {
      const prev = map.get(sub.assignment_id);
      const isAc = sub.overall_status === "accepted";
      if (!prev) {
        map.set(sub.assignment_id, {
          bestScore: sub.total_score,
          accepted: isAc,
          attempts: 1,
        });
      } else {
        map.set(sub.assignment_id, {
          bestScore: Math.max(prev.bestScore, sub.total_score),
          accepted: prev.accepted || isAc,
          attempts: prev.attempts + 1,
        });
      }
    }
    return map;
  }, [studentSubmissions]);

  const groupedCourses = useMemo(() => {
    const courseMap = new Map<number, Course>();
    courses.forEach((c) => courseMap.set(c.id, c));

    const groups = new Map<
      number,
      { course: Course | null; courseId: number; items: Assignment[] }
    >();

    for (const item of assignments) {
      const cid = item.course_id ?? item.course?.id ?? 0;
      const existing = groups.get(cid);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(cid, {
          courseId: cid,
          course: courseMap.get(cid) ?? item.course ?? null,
          items: [item],
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      (a.course?.code ?? "").localeCompare(b.course?.code ?? "")
    );
  }, [assignments, courses]);

  const totalGroupPages = Math.max(
    1,
    Math.ceil(groupedCourses.length / GROUPS_PER_PAGE)
  );
  const safeGroupPage = Math.min(groupPage, totalGroupPages);
  const paginatedCourseGroups = useMemo(() => {
    const start = (safeGroupPage - 1) * GROUPS_PER_PAGE;
    return groupedCourses.slice(start, start + GROUPS_PER_PAGE);
  }, [groupedCourses, safeGroupPage]);

  const groupedMeta: PaginationMeta = useMemo(
    () => ({
      current_page: safeGroupPage,
      per_page: GROUPS_PER_PAGE,
      total: groupedCourses.length,
      total_pages: totalGroupPages,
    }),
    [safeGroupPage, groupedCourses.length, totalGroupPages]
  );

  const handleSwitchView = (nextView: AssignmentView) => {
    setView(nextView);
    setGroupPage(1);
    setNotice(null);
    void fetchAssignments({ nextView, page: 1 });
  };

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    setGroupPage(1);
    void fetchAssignments({ page: 1 });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseId) {
      setError("Vui lòng chọn khóa học cho bài tập.");
      return;
    }

    const selectedLang =
      languages.find((l) => String(l.id) === languageId) ??
      FALLBACK_JUDGE0_LANGUAGES[0];

    setCreating(true);
    setError(null);
    setNotice(null);

    try {
      const res = await assignmentService.create({
        course_id: Number(courseId),
        title: title.trim(),
        description: description.trim(),
        language_id: selectedLang.id,
        language_name: selectedLang.name,
        max_score: maxScore ? Number(maxScore) : 100,
        time_limit: timeLimit ? Number(timeLimit) : 2000,
        memory_limit: memoryLimit ? Number(memoryLimit) : 128000,
        max_submissions: maxSubmissions ? Number(maxSubmissions) : null,
        start_time: toApiDateTime(startTime),
        end_time: toApiDateTime(endTime),
        status,
        plagiarism_check: plagiarismCheck,
      });
      setNotice(
        `${res.message} Mở chi tiết bài tập để thêm bộ Test Case chấm điểm.`
      );
      setTitle("");
      setDescription("");
      setShowCreate(false);
      setView("active");
      setGroupPage(1);
      await fetchAssignments({ nextView: "active", page: 1 });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tạo bài tập mới."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSoftDelete = async (item: Assignment) => {
    if (!window.confirm(`Chuyển bài tập "${item.title}" vào thùng rác?`)) {
      return;
    }
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      const res = await assignmentService.remove(item.id);
      setNotice(res.message);
      await fetchAssignments({ page: meta.current_page });
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Không thể xóa bài tập."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (item: Assignment) => {
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      const res = await assignmentService.restore(item.id);
      setNotice(res.message);
      await fetchAssignments({ nextView: "trashed", page: meta.current_page });
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể khôi phục bài tập."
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
            Bài tập lập trình
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {isStaff
              ? "Tổ chức bài tập theo từng lớp học, quản lý bộ test case, theo dõi bài nộp và thùng rác."
              : "Bài tập được sắp xếp theo từng lớp học phần. Chọn bài tập để đọc đề, kiểm tra test mẫu và nộp mã nguồn."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isStaff ? (
            <SegmentedTabs<AssignmentView>
              value={view}
              onChange={handleSwitchView}
              options={[
                { value: "active", label: "Đang quản lý" },
                { value: "trashed", label: "Thùng rác" },
              ]}
            />
          ) : null}

          {isStaff && !showCreate ? (
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Tạo bài tập
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}
      {notice ? <AlertBanner tone="success" message={notice} /> : null}

      {isStaff && showCreate ? (
        <Panel>
          <PanelHeader
            title="Tạo bài tập lập trình mới"
            description="Mỗi bài tập gắn cố định một ngôn ngữ lập trình chấm điểm qua Judge0."
            actions={
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Đóng biểu mẫu tạo bài tập"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            }
          />
          <form onSubmit={handleCreate} className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Khóa học
                </label>
                <Select
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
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
                  value={languageId}
                  onChange={(e) => setLanguageId(e.target.value)}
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
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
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
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(e.target.value)}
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
                  value={memoryLimit}
                  onChange={(e) => setMemoryLimit(e.target.value)}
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
                  value={maxSubmissions}
                  onChange={(e) => setMaxSubmissions(e.target.value)}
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
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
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
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Trạng thái
                </label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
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
                checked={plagiarismCheck}
                onChange={(e) => setPlagiarismCheck(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
              />
              <span>Bật kiểm tra tương đồng mã nguồn (plagiarism check)</span>
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowCreate(false)}
              >
                Hủy
              </Button>
              <Button type="submit" loading={creating}>
                Lưu bài tập
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel>
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={handleFilter}
            className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm bài tập..."
                className="pl-9"
              />
            </div>

            <Select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="sm:w-60 shrink-0"
            >
              <option value="">Tất cả khóa học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name}
                </option>
              ))}
            </Select>

            {isStaff ? (
              <Select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as AssignmentStatus | "")
                }
                className="sm:w-44 shrink-0"
              >
                <option value="">Mọi trạng thái</option>
                <option value="published">Đã phát hành</option>
                <option value="draft">Bản nháp</option>
                <option value="closed">Đã đóng</option>
              </Select>
            ) : null}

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
        ) : assignments.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Code2 className="h-5 w-5" strokeWidth={1.75} />}
              title={
                view === "trashed"
                  ? "Thùng rác bài tập đang trống"
                  : "Chưa có bài tập nào"
              }
              description={
                view === "trashed"
                  ? "Các bài tập bị xóa mềm sẽ nằm tại đây để có thể khôi phục."
                  : "Không tìm thấy bài tập phù hợp với bộ lọc hiện tại."
              }
            />
          </div>
        ) : showGroupedByCourse ? (
          <>
            <div className="divide-y divide-[var(--border-subtle)]">
              {paginatedCourseGroups.map((group) => (
              <div key={group.courseId} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <BookOpen
                      className="h-4 w-4 shrink-0 text-[var(--accent-solid)]"
                      strokeWidth={1.75}
                    />
                    {group.course ? (
                      <>
                        {isStaff ? (
                          <Link
                            href={`/courses/${group.course.id}`}
                            className="text-sm font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-solid)] hover:underline"
                          >
                            <span className="font-mono text-[var(--accent-solid)]">
                              [{group.course.code}]
                            </span>{" "}
                            {group.course.name}
                          </Link>
                        ) : (
                          <span className="text-sm font-semibold text-[var(--ink-primary)]">
                            <span className="font-mono text-[var(--accent-solid)]">
                              [{group.course.code}]
                            </span>{" "}
                            {group.course.name}
                          </span>
                        )}
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          · {group.course.semester}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-semibold text-[var(--ink-primary)]">
                        Khóa học khác
                      </span>
                    )}
                    <Badge tone="neutral">{group.items.length} bài tập</Badge>
                  </div>

                  {group.course && isStaff ? (
                    <div className="flex items-center gap-3 text-xs">
                      <Link
                        href={`/courses/${group.course.id}`}
                        className="font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:underline"
                      >
                        Mở lớp học
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setCourseId(String(group.course?.id ?? ""));
                          setShowCreate(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="font-medium text-[var(--accent-solid)] hover:underline cursor-pointer"
                      >
                        + Thêm bài tập
                      </button>
                    </div>
                  ) : null}
                </div>

                {!isStaff ? (
                  <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
                    {group.items.map((item) => {
                      const prog = studentProgressMap.get(item.id);
                      const isAccepted = prog?.accepted ?? false;
                      const hasTried = (prog?.attempts ?? 0) > 0;
                      return (
                        <Link
                          key={item.id}
                          href={`/assignments/${item.id}`}
                          className="group flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--surface-sunken)]/55 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span
                              className={
                                isAccepted
                                  ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                                  : hasTried
                                    ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                                    : "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-sunken)] text-[var(--ink-secondary)]"
                              }
                            >
                              {isAccepted ? (
                                <CheckCircle2
                                  className="h-4 w-4"
                                  strokeWidth={1.9}
                                />
                              ) : hasTried ? (
                                <Clock className="h-4 w-4" strokeWidth={1.9} />
                              ) : (
                                <Code2 className="h-4 w-4" strokeWidth={1.9} />
                              )}
                            </span>

                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-solid)] transition-colors">
                                {item.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-secondary)]">
                                <span>{item.language_name || "—"}</span>
                                <span>·</span>
                                <span className="font-mono tabular-nums">
                                  Tối đa {item.max_score ?? 100}đ
                                </span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Hạn: {formatDateTime(item.end_time)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                            {isAccepted ? (
                              <Badge tone="success">
                                Đạt · {prog?.bestScore ?? item.max_score ?? 100}đ
                              </Badge>
                            ) : hasTried ? (
                              <Badge tone="warning">
                                {prog?.bestScore ?? 0}/{item.max_score ?? 100}đ
                              </Badge>
                            ) : (
                              <Badge tone="neutral">Chưa làm</Badge>
                            )}

                            {(() => {
                              const st = formatAssignmentStatus(item);
                              return <Badge tone={st.tone}>{st.label}</Badge>;
                            })()}

                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-solid)]">
                              {isAccepted ? "Xem lại" : "Làm bài"}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                    <table className="w-full table-fixed text-left text-sm">
                      <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/55 text-xs font-medium text-[var(--ink-secondary)]">
                        <tr>
                          <th className="px-4 py-2.5">Bài tập</th>
                          <th className="w-36 px-3 py-2.5">Ngôn ngữ</th>
                          <th className="w-16 px-3 py-2.5 text-right">Điểm</th>
                          <th className="w-36 px-3 py-2.5">Hạn nộp</th>
                          <th className="w-28 px-3 py-2.5 text-center">Trạng thái</th>
                          <th className="w-16 px-3 py-2.5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {group.items.map((item) => (
                          <tr
                            key={item.id}
                            role="link"
                            tabIndex={0}
                            onClick={() => router.push(`/assignments/${item.id}`)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                router.push(`/assignments/${item.id}`);
                              }
                            }}
                            className="cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-solid)]"
                          >
                            <td className="px-4 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                              {item.title}
                            </td>
                            <td className="px-3 py-3 align-middle truncate text-xs text-[var(--ink-secondary)]">
                              {item.language_name || "—"}
                            </td>
                            <td className="px-3 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                              {item.max_score ?? 100}
                            </td>
                            <td className="px-3 py-3 align-middle whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                              {formatDateTime(item.end_time)}
                            </td>
                            <td className="px-3 py-3 align-middle text-center whitespace-nowrap">
                              {(() => {
                                const st = formatAssignmentStatus(item);
                                return <Badge tone={st.tone}>{st.label}</Badge>;
                              })()}
                            </td>
                            <td
                              className="px-3 py-3 align-middle text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 px-0"
                                loading={busyId === item.id}
                                onClick={() => handleSoftDelete(item)}
                                aria-label={`Xóa bài tập ${item.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-[var(--status-danger-fg)]" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
            </div>
            <Pagination
              meta={groupedMeta}
              loading={loading}
              itemLabel="lớp học"
              onPageChange={(page) => {
                setGroupPage(page);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Bài tập</th>
                    <th className="w-24 px-3 py-3">Khóa học</th>
                    <th className="w-36 px-3 py-3">Ngôn ngữ</th>
                    <th className="w-16 px-3 py-3 text-right">Điểm</th>
                    <th className="w-36 px-3 py-3">Hạn nộp</th>
                    <th className="w-28 px-3 py-3 text-center">Trạng thái</th>
                    <th className="w-28 px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {assignments.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--surface-sunken)]/35 transition-colors"
                    >
                      <td className="px-4 py-3.5 align-middle truncate font-medium text-[var(--ink-primary)]">
                        {item.title}
                      </td>
                      <td className="px-3 py-3.5 align-middle truncate text-xs text-[var(--ink-secondary)]">
                        {item.course ? (
                          <span className="font-mono">{item.course.code}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3.5 align-middle truncate text-xs text-[var(--ink-secondary)]">
                        {item.language_name || "—"}
                      </td>
                      <td className="px-3 py-3.5 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                        {item.max_score ?? 100}
                      </td>
                      <td className="px-3 py-3.5 align-middle whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                        {formatDateTime(item.end_time)}
                      </td>
                      <td className="px-3 py-3.5 align-middle text-center whitespace-nowrap">
                        {(() => {
                          const st = formatAssignmentStatus(item);
                          return <Badge tone={st.tone}>{st.label}</Badge>;
                        })()}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyId === item.id}
                          onClick={() => handleRestore(item)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Khôi phục
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              meta={meta}
              loading={loading}
              onPageChange={(page) => void fetchAssignments({ page })}
            />
          </>
        )}
      </Panel>
    </div>
  );
}
