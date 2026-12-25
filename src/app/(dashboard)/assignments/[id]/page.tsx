"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Loader2,
  Paperclip,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  TerminalSquare,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Panel, PanelHeader, SegmentedTabs } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import {
  FALLBACK_JUDGE0_LANGUAGES,
  formatAssignmentStatus,
  formatDateTime,
  formatSubmissionStatus,
  toApiDateTime,
  toDateTimeLocalValue,
} from "@/lib/format";
import { assignmentService } from "@/services/assignment.service";
import { courseService } from "@/services/course.service";
import { submissionService } from "@/services/submission.service";
import { uploadService } from "@/services/upload.service";
import { ApiRequestError } from "@/types/api";
import type {
  Assignment,
  AssignmentLeaderboardResponse,
  AssignmentStatus,
  TestCase,
} from "@/types/assignment";
import type { User } from "@/types/auth";
import type {
  Judge0Language,
  Submission,
  SubmissionPollingStatus,
} from "@/types/submission";
import type { UploadedFileMeta } from "@/types/upload";

type StudentTab = "problem" | "leaderboard" | "history";
type StaffTab =
  | "submissions"
  | "testcases"
  | "problem"
  | "leaderboard"
  | "sandbox"
  | "settings";
type StaffSubmissionView = "by_student" | "all_attempts";
type StudentSubmissionFilter =
  | "all"
  | "submitted"
  | "unsubmitted"
  | "accepted"
  | "not_accepted";

export default function AssignmentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStaff = hasRole("lecturer", "admin");

  const [studentTab, setStudentTab] = useState<StudentTab>("problem");
  const [staffTab, setStaffTab] = useState<StaffTab>("submissions");
  const [staffSubView, setStaffSubView] =
    useState<StaffSubmissionView>("by_student");
  const [studentSubFilter, setStudentSubFilter] =
    useState<StudentSubmissionFilter>("all");
  const [studentSubSearch, setStudentSubSearch] = useState("");

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [leaderboard, setLeaderboard] =
    useState<AssignmentLeaderboardResponse | null>(null);
  const [history, setHistory] = useState<Submission[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<User[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [languages, setLanguages] = useState<Judge0Language[]>(
    FALLBACK_JUDGE0_LANGUAGES
  );

  // Leaderboard filters
  const [lbQuery, setLbQuery] = useState("");
  const [lbMaxRank, setLbMaxRank] = useState("");
  const [lbMinScore, setLbMinScore] = useState("");
  const [loadingLb, setLoadingLb] = useState(false);

  // Code Editor + Polling
  const [sourceCode, setSourceCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pollingStatus, setPollingStatus] =
    useState<SubmissionPollingStatus | null>(null);
  const [latestSubmission, setLatestSubmission] = useState<Submission | null>(
    null
  );

  // Test case form (Add / Edit)
  const [editingTcId, setEditingTcId] = useState<number | null>(null);
  const [tcInput, setTcInput] = useState("");
  const [tcExpected, setTcExpected] = useState("");
  const [tcScore, setTcScore] = useState("20");
  const [tcOrder, setTcOrder] = useState("1");
  const [tcIsSample, setTcIsSample] = useState(false);
  const [savingTc, setSavingTc] = useState(false);
  const [loadingTcDetail, setLoadingTcDetail] = useState(false);
  const activeEditTcIdRef = useRef<number | null>(null);

  // Multiple attachment upload (settings tab)
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadedAttachments, setUploadedAttachments] = useState<
    UploadedFileMeta[]
  >([]);

  // Assignment edit settings form
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLangId, setEditLangId] = useState("");
  const [editMaxScore, setEditMaxScore] = useState("100");
  const [editTimeLimit, setEditTimeLimit] = useState("2000");
  const [editMemoryLimit, setEditMemoryLimit] = useState("128000");
  const [editMaxSubs, setEditMaxSubs] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editEndTime, setEditEndTime] = useState("");
  const [editStatus, setEditStatus] = useState<AssignmentStatus>("published");
  const [editPlagiarism, setEditPlagiarism] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deletingAssignment, setDeletingAssignment] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [data, lb, subs, langs] = await Promise.all([
          assignmentService.get(params.id),
          assignmentService.leaderboard(params.id).catch(() => null),
          submissionService
            .list({
              assignment_id: Number(params.id),
              per_page: isStaff ? 100 : 12,
            })
            .catch(() => null),
          isStaff
            ? submissionService.languages().catch(() => [])
            : Promise.resolve([]),
        ]);
        if (!active) return;

        setAssignment(data);
        setEditTitle(data.title);
        setEditDescription(data.description ?? "");
        setEditLangId(String(data.language_id ?? 71));
        setEditMaxScore(String(data.max_score ?? 100));
        setEditTimeLimit(String(data.time_limit ?? 2000));
        setEditMemoryLimit(String(data.memory_limit ?? 128000));
        setEditMaxSubs(
          data.max_submissions !== null && data.max_submissions !== undefined
            ? String(data.max_submissions)
            : ""
        );
        setEditStartTime(toDateTimeLocalValue(data.start_time));
        setEditEndTime(toDateTimeLocalValue(data.end_time));
        setEditStatus(data.status ?? "published");
        setEditPlagiarism(Boolean(data.plagiarism_check));

        if (lb) setLeaderboard(lb);
        if (subs) setHistory(subs.items);
        if (Array.isArray(langs) && langs.length > 0) setLanguages(langs);

        if (isStaff) {
          const [tcRes, studentsRes] = await Promise.all([
            assignmentService
              .listTestCases(params.id, { per_page: 100 })
              .catch(() => null),
            data.course_id
              ? courseService
                  .students(data.course_id, { per_page: 100 })
                  .catch(() => null)
              : Promise.resolve(null),
          ]);
          if (active && tcRes) {
            setTestCases(tcRes.items);
            setTcOrder(String(tcRes.items.length + 1));
          }
          if (active && studentsRes) {
            setEnrolledStudents(studentsRes.items);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Không thể tải chi tiết bài tập."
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
  }, [params.id, isStaff]);

  // Poll Judge0 grading status until finished
  useEffect(() => {
    if (!pollingStatus || pollingStatus.is_finished) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const updated = await submissionService.status(
          pollingStatus.submission_id
        );
        setPollingStatus(updated);
        if (updated.is_finished) {
          const [fullSub, lb, subs] = await Promise.all([
            submissionService.get(updated.submission_id).catch(() => null),
            assignmentService.leaderboard(params.id).catch(() => null),
            submissionService
              .list({
                assignment_id: Number(params.id),
                per_page: isStaff ? 100 : 12,
              })
              .catch(() => null),
          ]);
          if (fullSub) setLatestSubmission(fullSub);
          if (lb) setLeaderboard(lb);
          if (subs) setHistory(subs.items);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [pollingStatus, params.id, isStaff]);

  // Aggregate per-student submission summary for Lecturers & Admin
  const studentRows = useMemo(() => {
    const map = new Map<
      number,
      {
        userId: number;
        name: string;
        studentId: string | null;
        attempts: number;
        bestScore: number;
        bestSubmission: Submission | null;
        latestSubmission: Submission | null;
      }
    >();

    for (const sv of enrolledStudents) {
      map.set(sv.id, {
        userId: sv.id,
        name: sv.name,
        studentId: sv.student_id ?? null,
        attempts: 0,
        bestScore: 0,
        bestSubmission: null,
        latestSubmission: null,
      });
    }

    for (const sub of history) {
      const uid = sub.user_id;
      const existing = map.get(uid) ?? {
        userId: uid,
        name: sub.user?.name || "Sinh viên",
        studentId: sub.user?.student_id ?? null,
        attempts: 0,
        bestScore: 0,
        bestSubmission: null,
        latestSubmission: null,
      };
      existing.attempts += 1;
      if (
        !existing.latestSubmission ||
        (sub.submitted_at ?? "") >
          (existing.latestSubmission.submitted_at ?? "")
      ) {
        existing.latestSubmission = sub;
      }
      if (
        !existing.bestSubmission ||
        sub.total_score > existing.bestScore ||
        (sub.total_score === existing.bestScore &&
          sub.overall_status === "accepted")
      ) {
        existing.bestScore = sub.total_score;
        existing.bestSubmission = sub;
      }
      map.set(uid, existing);
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.attempts === 0 && b.attempts > 0) return 1;
      if (a.attempts > 0 && b.attempts === 0) return -1;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      return a.name.localeCompare(b.name);
    });
  }, [enrolledStudents, history]);

  const studentSummaryMetrics = useMemo(() => {
    const total = studentRows.length;
    const submitted = studentRows.filter((r) => r.attempts > 0).length;
    const accepted = studentRows.filter(
      (r) => r.bestSubmission?.overall_status === "accepted"
    ).length;
    return {
      total,
      submitted,
      unsubmitted: total - submitted,
      accepted,
    };
  }, [studentRows]);

  const filteredStudentRows = useMemo(() => {
    const q = studentSubSearch.trim().toLowerCase();
    return studentRows.filter((row) => {
      if (q) {
        const matchName = row.name.toLowerCase().includes(q);
        const matchMssv = (row.studentId ?? "").toLowerCase().includes(q);
        if (!matchName && !matchMssv) return false;
      }
      if (studentSubFilter === "submitted") return row.attempts > 0;
      if (studentSubFilter === "unsubmitted") return row.attempts === 0;
      if (studentSubFilter === "accepted") {
        return row.bestSubmission?.overall_status === "accepted";
      }
      if (studentSubFilter === "not_accepted") {
        return (
          row.attempts > 0 &&
          row.bestSubmission?.overall_status !== "accepted"
        );
      }
      return true;
    });
  }, [studentRows, studentSubSearch, studentSubFilter]);

  const handleSubmitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignment) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const res = await submissionService.submit(assignment.id, {
        source_code: sourceCode,
        language_id: assignment.language_id,
      });
      setNotice(res.message);
      setLatestSubmission(res.submission);
      setPollingStatus({
        submission_id: res.submission.id,
        overall_status: res.submission.overall_status,
        total_score: res.submission.total_score,
        passed_count: res.submission.passed_count,
        total_count: res.submission.total_count,
        is_finished: res.submission.is_finished,
      });
      setHistory((prev) => [res.submission, ...prev]);
      if (res.submission.is_finished) {
        const fullSub = await submissionService
          .get(res.submission.id)
          .catch(() => null);
        if (fullSub) setLatestSubmission(fullSub);
      }
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Nộp bài thất bại. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilterLeaderboard = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingLb(true);
    setError(null);
    try {
      const lb = await assignmentService.leaderboard(params.id, {
        q: lbQuery.trim() || undefined,
        max_rank: lbMaxRank ? Number(lbMaxRank) : undefined,
        min_score: lbMinScore ? Number(lbMinScore) : undefined,
      });
      setLeaderboard(lb);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể lọc bảng xếp hạng."
      );
    } finally {
      setLoadingLb(false);
    }
  };

  const resetTcForm = (nextOrder?: number) => {
    activeEditTcIdRef.current = null;
    setEditingTcId(null);
    setLoadingTcDetail(false);
    setTcInput("");
    setTcExpected("");
    setTcScore("20");
    setTcOrder(String(nextOrder ?? testCases.length + 1));
    setTcIsSample(false);
  };

  const startEditTc = async (tc: TestCase) => {
    activeEditTcIdRef.current = tc.id;
    setEditingTcId(tc.id);
    setTcInput(tc.input ?? "");
    setTcExpected(tc.expected_output ?? "");
    setTcScore(String(tc.score));
    setTcOrder(String(tc.order));
    setTcIsSample(tc.is_sample);
    setLoadingTcDetail(true);

    try {
      const fresh = await assignmentService.getTestCase(tc.id);
      if (activeEditTcIdRef.current !== tc.id) return;
      setTcInput(fresh.input ?? "");
      setTcExpected(fresh.expected_output ?? "");
      setTcScore(String(fresh.score));
      setTcOrder(String(fresh.order));
      setTcIsSample(Boolean(fresh.is_sample));
    } catch {
      // Giữ dữ liệu hiện có từ danh sách nếu không tải lại được chi tiết.
    } finally {
      if (activeEditTcIdRef.current === tc.id) {
        setLoadingTcDetail(false);
      }
    }
  };

  const handleUploadAttachments = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (selected.length === 0) return;

    if (selected.length > 10) {
      setError("Chỉ được tải lên tối đa 10 tệp tin trong một lần.");
      return;
    }

    setUploadingFiles(true);
    setError(null);
    setNotice(null);
    try {
      const res = await uploadService.uploadMultiple(selected, "assignments");
      const newFiles = res.result.files ?? [];
      setUploadedAttachments((prev) => [...newFiles, ...prev]);
      setNotice(
        `${res.message} (${newFiles.length} tệp — bấm "Chèn vào mô tả" để đính kèm vào đề bài.)`
      );
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tải danh sách tệp lên."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleInsertAttachments = (filesToInsert: UploadedFileMeta[]) => {
    if (filesToInsert.length === 0) return;
    const block = filesToInsert
      .map((f) => `- [${f.original_name}](${f.url})`)
      .join("\n");
    setEditDescription((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return `Tài liệu đính kèm:\n${block}`;
      if (trimmed.includes("Tài liệu đính kèm:")) {
        return `${trimmed}\n${block}`;
      }
      return `${trimmed}\n\nTài liệu đính kèm:\n${block}`;
    });
    setNotice("Đã chèn liên kết tài liệu vào mô tả. Nhớ bấm Lưu thay đổi.");
  };

  const handleSaveTestCase = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignment) return;
    setSavingTc(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        input: tcInput,
        expected_output: tcExpected,
        score: Number(tcScore),
        order: Number(tcOrder) || 1,
        is_sample: tcIsSample,
      };
      if (editingTcId) {
        const res = await assignmentService.updateTestCase(editingTcId, payload);
        setNotice(res.message);
      } else {
        const res = await assignmentService.createTestCase(
          assignment.id,
          payload
        );
        setNotice(res.message);
      }
      const [tcRes, refreshedAssignment] = await Promise.all([
        assignmentService.listTestCases(assignment.id, { per_page: 100 }),
        assignmentService.get(assignment.id),
      ]);
      setTestCases(tcRes.items);
      setAssignment(refreshedAssignment);
      resetTcForm(tcRes.items.length + 1);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể lưu test case."
      );
    } finally {
      setSavingTc(false);
    }
  };

  const handleDeleteTestCase = async (tc: TestCase) => {
    if (!assignment) return;
    if (!window.confirm(`Xóa Test Case #${tc.order} (${tc.score} điểm)?`)) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await assignmentService.deleteTestCase(tc.id);
      setNotice(res.message);
      const next = testCases.filter((item) => item.id !== tc.id);
      setTestCases(next);
      if (editingTcId === tc.id) {
        resetTcForm(next.length + 1);
      }
      const refreshedAssignment = await assignmentService.get(assignment.id);
      setAssignment(refreshedAssignment);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể xóa test case."
      );
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignment) return;
    setSavingSettings(true);
    setError(null);
    setNotice(null);

    const matchedLang = languages.find((l) => String(l.id) === editLangId);
    try {
      const res = await assignmentService.update(assignment.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        language_id: Number(editLangId),
        language_name:
          matchedLang?.name ||
          assignment.language_name ||
          `Lang ${editLangId}`,
        max_score: editMaxScore ? Number(editMaxScore) : 100,
        time_limit: editTimeLimit ? Number(editTimeLimit) : 2000,
        memory_limit: editMemoryLimit ? Number(editMemoryLimit) : 128000,
        max_submissions: editMaxSubs ? Number(editMaxSubs) : null,
        start_time: toApiDateTime(editStartTime),
        end_time: toApiDateTime(editEndTime),
        status: editStatus,
        plagiarism_check: editPlagiarism,
      });
      setAssignment((prev) =>
        prev ? { ...prev, ...res.assignment } : res.assignment
      );
      setNotice(res.message);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật bài tập."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteAssignment = async () => {
    if (!assignment) return;
    if (
      !window.confirm(
        `Chuyển bài tập "${assignment.title}" vào thùng rác? Bạn có thể khôi phục lại sau.`
      )
    ) {
      return;
    }
    setDeletingAssignment(true);
    setError(null);
    try {
      await assignmentService.remove(assignment.id);
      router.replace("/assignments");
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Không thể xóa bài tập."
      );
      setDeletingAssignment(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-96" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="space-y-4">
        <Link
          href="/assignments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Danh sách bài tập
        </Link>
        <AlertBanner
          tone="danger"
          message={error || "Không tìm thấy bài tập."}
        />
      </div>
    );
  }

  const liveStatus = pollingStatus
    ? formatSubmissionStatus(pollingStatus.overall_status)
    : null;
  const lineCount = Math.max(18, sourceCode.split("\n").length);

  const renderProblemPanel = () => (
    <Panel>
      <div className="p-5">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Mô tả yêu cầu
        </h2>
        <div className="mt-2.5 max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
          {assignment.description}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] p-5">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
          Test case mẫu
        </h3>
        {!assignment.test_cases || assignment.test_cases.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Bài tập này chưa có test case mẫu công khai.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {assignment.test_cases.map((tc, index) => (
              <div
                key={tc.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/55 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Ví dụ {index + 1}
                    {!tc.is_sample ? " (Ẩn)" : ""}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                    {tc.score} điểm
                  </span>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Input
                    </p>
                    <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 font-mono text-xs">
                      {tc.input ?? "(trống)"}
                    </pre>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Expected Output
                    </p>
                    <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 font-mono text-xs">
                      {tc.expected_output ?? "(trống)"}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );

  const renderLeaderboardPanel = () => (
    <Panel>
      <form
        onSubmit={handleFilterLeaderboard}
        className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] p-3.5"
      >
        <div className="relative flex-1 min-w-[140px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <Input
            value={lbQuery}
            onChange={(e) => setLbQuery(e.target.value)}
            placeholder="Tên / MSSV..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Input
          type="number"
          min={1}
          value={lbMaxRank}
          onChange={(e) => setLbMaxRank(e.target.value)}
          placeholder="Top N"
          className="h-8 w-20 font-mono text-xs tabular-nums"
        />
        <Input
          type="number"
          min={0}
          value={lbMinScore}
          onChange={(e) => setLbMinScore(e.target.value)}
          placeholder="Điểm >="
          className="h-8 w-24 font-mono text-xs tabular-nums"
        />
        <Button type="submit" size="sm" variant="secondary" loading={loadingLb}>
          Lọc
        </Button>
      </form>

      {!leaderboard || leaderboard.leaderboard.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Trophy className="h-5 w-5" strokeWidth={1.75} />}
            title="Chưa có dữ liệu xếp hạng"
            description="Sinh viên có điểm cao nhất và nộp sớm nhất sẽ đứng đầu bảng."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 font-medium text-[var(--ink-secondary)]">
              <tr>
                <th className="px-4 py-2.5">Hạng</th>
                <th className="px-4 py-2.5">Sinh viên</th>
                <th className="px-4 py-2.5 text-right">Điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {leaderboard.leaderboard.map((row) => (
                <tr key={row.user_id}>
                  <td className="px-4 py-2.5 font-mono font-semibold tabular-nums">
                    #{row.rank}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-[var(--ink-primary)]">
                      {row.user?.name || "Sinh viên"}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {row.user?.student_id || "—"} · {row.submissions_count}{" "}
                      lượt
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                    {row.max_score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );

  const renderCodeSandbox = () => (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmitCode}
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
              onClick={() => setSourceCode("")}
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
            onChange={(e) => setSourceCode(e.target.value)}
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
            <Link
              href="/assignments"
              className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Danh sách bài tập
            </Link>
            {assignment.course ? (
              <>
                <span>/</span>
                <Link
                  href={`/courses/${assignment.course.id}`}
                  className="font-medium text-[var(--accent-solid)] hover:underline"
                >
                  [{assignment.course.code}] {assignment.course.name}
                </Link>
              </>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-2xl">
              {assignment.title}
            </h1>
            {(() => {
              const st = formatAssignmentStatus(assignment);
              return <Badge tone={st.tone}>{st.label}</Badge>;
            })()}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-secondary)]">
            <span>
              Ngôn ngữ:{" "}
              <strong className="font-medium text-[var(--ink-primary)]">
                {assignment.language_name}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              {assignment.time_limit ?? 2000} ms
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Cpu className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              {assignment.memory_limit ?? 128000} KB
            </span>
            <span>
              Điểm tối đa:{" "}
              <strong className="font-mono tabular-nums text-[var(--ink-primary)]">
                {assignment.max_score ?? 100}
              </strong>
            </span>
            <span className="tabular-nums">
              Hạn nộp: {formatDateTime(assignment.end_time)}
            </span>
          </div>
        </div>
      </div>

      {error ? <AlertBanner tone="danger" message={error} /> : null}
      {notice ? <AlertBanner tone="success" message={notice} /> : null}

      {isStaff ? (
        /* ================= STAFF MANAGEMENT LAYOUT ================= */
        <div className="space-y-5">
          <SegmentedTabs<StaffTab>
            value={staffTab}
            onChange={setStaffTab}
            options={[
              {
                value: "submissions",
                label: "Bài nộp sinh viên",
                count: history.length,
              },
              {
                value: "testcases",
                label: "Bộ Test Case",
                count: testCases.length,
              },
              { value: "problem", label: "Đề bài & Mẫu" },
              {
                value: "leaderboard",
                label: "Bảng xếp hạng",
                count: leaderboard?.leaderboard.length,
              },
              { value: "sandbox", label: "Nộp thử" },
              { value: "settings", label: "Cài đặt" },
            ]}
          />

          {staffTab === "submissions" ? (
            <div className="space-y-5">
              {/* Student Completion KPIs */}
              <Panel>
                <div className="grid grid-cols-2 divide-y divide-[var(--border-subtle)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="px-5 py-3.5">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Sinh viên trong lớp
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--ink-primary)]">
                      {studentSummaryMetrics.total}
                    </p>
                  </div>
                  <div className="px-5 py-3.5">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Đã tham gia nộp
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--accent-solid)]">
                      {studentSummaryMetrics.submitted}
                    </p>
                  </div>
                  <div className="px-5 py-3.5">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Đạt toàn bộ (AC)
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--status-success-fg)]">
                      {studentSummaryMetrics.accepted}
                    </p>
                  </div>
                  <div className="px-5 py-3.5">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Chưa nộp bài
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--status-warning-fg)]">
                      {studentSummaryMetrics.unsubmitted}
                    </p>
                  </div>
                </div>
              </Panel>

              <Panel>
                <PanelHeader
                  title={
                    staffSubView === "by_student"
                      ? "Tổng hợp kết quả theo từng sinh viên"
                      : "Nhật ký tất cả lượt nộp của bài tập"
                  }
                  description={
                    staffSubView === "by_student"
                      ? "Mỗi sinh viên hiển thị 1 dòng với điểm cao nhất và trạng thái đã nộp / chưa nộp."
                      : "Danh sách từng lần nộp chi tiết theo thứ tự thời gian."
                  }
                  actions={
                    <SegmentedTabs<StaffSubmissionView>
                      value={staffSubView}
                      onChange={setStaffSubView}
                      options={[
                        { value: "by_student", label: "Theo sinh viên" },
                        {
                          value: "all_attempts",
                          label: "Tất cả lượt nộp",
                          count: history.length,
                        },
                      ]}
                    />
                  }
                />

                {staffSubView === "by_student" ? (
                  <>
                    <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] px-5 py-3 sm:flex-row sm:items-center">
                      <div className="relative flex-1 max-w-xs">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
                        <Input
                          value={studentSubSearch}
                          onChange={(e) => setStudentSubSearch(e.target.value)}
                          placeholder="Tên / MSSV..."
                          className="pl-9"
                        />
                      </div>
                      <Select
                        value={studentSubFilter}
                        onChange={(e) =>
                          setStudentSubFilter(
                            e.target.value as StudentSubmissionFilter
                          )
                        }
                        className="sm:w-48"
                      >
                        <option value="all">Tất cả sinh viên</option>
                        <option value="submitted">Đã nộp bài</option>
                        <option value="accepted">Đạt (AC)</option>
                        <option value="not_accepted">Đã nộp nhưng chưa AC</option>
                        <option value="unsubmitted">Chưa nộp bài</option>
                      </Select>
                    </div>

                    {filteredStudentRows.length === 0 ? (
                      <div className="p-6">
                        <EmptyState
                          icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                          title="Không có sinh viên phù hợp"
                          description="Thử thay đổi bộ lọc hoặc kiểm tra danh sách sinh viên trong lớp."
                        />
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full table-fixed text-left text-sm">
                          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                            <tr>
                              <th className="px-5 py-3">Sinh viên</th>
                              <th className="w-32 px-5 py-3">MSSV</th>
                              <th className="w-40 px-5 py-3 text-center">Trạng thái tốt nhất</th>
                              <th className="w-28 px-5 py-3 text-right">Số lượt nộp</th>
                              <th className="w-32 px-5 py-3 text-right">Điểm cao nhất</th>
                              <th className="w-40 px-5 py-3 text-right">Nộp gần nhất</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {filteredStudentRows.map((row) => {
                              const targetSub =
                                row.bestSubmission ?? row.latestSubmission;
                              const meta = targetSub
                                ? formatSubmissionStatus(
                                    targetSub.overall_status
                                  )
                                : null;
                              return (
                                <tr
                                  key={row.userId}
                                  role={targetSub ? "link" : undefined}
                                  tabIndex={targetSub ? 0 : undefined}
                                  onClick={() => {
                                    if (targetSub) {
                                      router.push(
                                        `/submissions/${targetSub.id}`
                                      );
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (
                                      targetSub &&
                                      (e.key === "Enter" || e.key === " ")
                                    ) {
                                      e.preventDefault();
                                      router.push(
                                        `/submissions/${targetSub.id}`
                                      );
                                    }
                                  }}
                                  className={
                                    targetSub
                                      ? "cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors"
                                      : "bg-[var(--surface-sunken)]/20"
                                  }
                                >
                                  <td className="px-5 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                                    {row.name}
                                  </td>
                                  <td className="px-5 py-3 align-middle whitespace-nowrap font-mono text-xs text-[var(--ink-secondary)]">
                                    {row.studentId || "—"}
                                  </td>
                                  <td className="px-5 py-3 align-middle text-center whitespace-nowrap">
                                    {meta ? (
                                      <Badge tone={meta.tone}>
                                        {meta.label}
                                      </Badge>
                                    ) : (
                                      <Badge tone="neutral">Chưa nộp</Badge>
                                    )}
                                  </td>
                                  <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                                    {row.attempts}
                                  </td>
                                  <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                                    {row.attempts > 0
                                      ? `${row.bestScore}/${assignment.max_score ?? 100}`
                                      : "—"}
                                  </td>
                                  <td className="px-5 py-3 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                                    {formatDateTime(
                                      row.latestSubmission?.submitted_at
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : history.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="Chưa có lượt nộp nào"
                      description="Các bài nộp của sinh viên cho đề bài này sẽ hiển thị tại đây."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full table-fixed text-left text-sm">
                      <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                        <tr>
                          <th className="px-5 py-3">Sinh viên</th>
                          <th className="w-40 px-5 py-3 text-center">Trạng thái</th>
                          <th className="w-28 px-5 py-3 text-right">Test đạt</th>
                          <th className="w-24 px-5 py-3 text-right">Điểm</th>
                          <th className="w-44 px-5 py-3 text-right">Thời gian nộp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {history.map((sub) => {
                          const meta = formatSubmissionStatus(
                            sub.overall_status
                          );
                          return (
                            <tr
                              key={sub.id}
                              role="link"
                              tabIndex={0}
                              onClick={() =>
                                router.push(`/submissions/${sub.id}`)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  router.push(`/submissions/${sub.id}`);
                                }
                              }}
                              className="cursor-pointer hover:bg-[var(--surface-sunken)]/60 transition-colors"
                            >
                              <td className="px-5 py-3 align-middle truncate font-medium text-[var(--ink-primary)]">
                                {sub.user?.name || "Sinh viên"}
                                {sub.user?.student_id ? (
                                  <span className="ml-1.5 font-mono text-xs text-[var(--ink-muted)]">
                                    ({sub.user.student_id})
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-5 py-3 align-middle text-center whitespace-nowrap">
                                <Badge tone={meta.tone}>{meta.label}</Badge>
                              </td>
                              <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs tabular-nums">
                                {sub.passed_count}/{sub.total_count}
                              </td>
                              <td className="px-5 py-3 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                                {sub.total_score}
                              </td>
                              <td className="px-5 py-3 align-middle text-right whitespace-nowrap text-xs tabular-nums text-[var(--ink-secondary)]">
                                {formatDateTime(sub.submitted_at)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>
          ) : null}

          {staffTab === "testcases" ? (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <Panel>
                  <PanelHeader
                    title={
                      editingTcId
                        ? "Chỉnh sửa Test Case"
                        : "Thêm Test Case mới"
                    }
                    description={
                      loadingTcDetail
                        ? "Đang đồng bộ dữ liệu mới nhất từ máy chủ..."
                        : undefined
                    }
                    actions={
                      editingTcId ? (
                        <button
                          type="button"
                          onClick={() => resetTcForm()}
                          aria-label="Đóng chỉnh sửa test case"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                        >
                          <X className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      ) : null
                    }
                  />
                  <form onSubmit={handleSaveTestCase} className="space-y-3 p-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-primary)]">
                        Input (stdin)
                      </label>
                      <Textarea
                        required
                        rows={3}
                        value={tcInput}
                        onChange={(e) => setTcInput(e.target.value)}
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
                        onChange={(e) => setTcExpected(e.target.value)}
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
                          onChange={(e) => setTcScore(e.target.value)}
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
                          onChange={(e) => setTcOrder(e.target.value)}
                          className="mt-1 font-mono text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tcIsSample}
                        onChange={(e) => setTcIsSample(e.target.checked)}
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
                      Chưa có test case nào. Sinh viên chỉ nộp được bài khi có ít
                      nhất 1 test case.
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
                                onClick={() => startEditTc(tc)}
                                aria-label={`Sửa test case ${tc.order}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteTestCase(tc)}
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
          ) : null}

          {staffTab === "problem" ? renderProblemPanel() : null}

          {staffTab === "leaderboard" ? renderLeaderboardPanel() : null}

          {staffTab === "sandbox" ? renderCodeSandbox() : null}

          {staffTab === "settings" ? (
            <Panel>
              <PanelHeader title="Cập nhật bài tập" />
              <form onSubmit={handleSaveSettings} className="space-y-4 p-5">
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Tiêu đề
                  </label>
                  <Input
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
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
                    onChange={(e) => setEditDescription(e.target.value)}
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
                        onChange={(e) => void handleUploadAttachments(e)}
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
                          onClick={() =>
                            handleInsertAttachments(uploadedAttachments)
                          }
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
                                onClick={() => handleInsertAttachments([file])}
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
                      onChange={(e) => setEditLangId(e.target.value)}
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
                        setEditStatus(e.target.value as AssignmentStatus)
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
                      onChange={(e) => setEditStartTime(e.target.value)}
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
                      onChange={(e) => setEditEndTime(e.target.value)}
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
                      onChange={(e) => setEditMaxScore(e.target.value)}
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
                      onChange={(e) => setEditMaxSubs(e.target.value)}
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
                      onChange={(e) => setEditTimeLimit(e.target.value)}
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
                      onChange={(e) => setEditMemoryLimit(e.target.value)}
                      className="mt-1.5 font-mono tabular-nums"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPlagiarism}
                    onChange={(e) => setEditPlagiarism(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
                  />
                  <span>Bật kiểm tra tương đồng mã nguồn</span>
                </label>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                  <Button
                    type="button"
                    variant="danger"
                    loading={deletingAssignment}
                    onClick={handleDeleteAssignment}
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
          ) : null}
        </div>
      ) : (
        /* ================= STUDENT IDE SPLIT WORKSPACE ================= */
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <SegmentedTabs<StudentTab>
              value={studentTab}
              onChange={setStudentTab}
              options={[
                { value: "problem", label: "Đề bài" },
                {
                  value: "leaderboard",
                  label: "Xếp hạng",
                  count: leaderboard?.leaderboard.length,
                },
                { value: "history", label: "Đã nộp", count: history.length },
              ]}
            />

            {studentTab === "problem" ? renderProblemPanel() : null}
            {studentTab === "leaderboard" ? renderLeaderboardPanel() : null}

            {studentTab === "history" ? (
              <Panel>
                {history.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      title="Chưa có lượt nộp nào"
                      description="Lịch sử nộp bài cho đề này sẽ hiển thị tại đây."
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {history.map((sub, idx) => {
                      const meta = formatSubmissionStatus(sub.overall_status);
                      return (
                        <Link
                          key={sub.id}
                          href={`/submissions/${sub.id}`}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[var(--surface-sunken)]/55 transition-colors"
                        >
                          <div>
                            <p className="font-medium text-[var(--ink-primary)]">
                              Lần nộp {history.length - idx}
                            </p>
                            <p className="mt-0.5 tabular-nums text-[var(--ink-muted)]">
                              {formatDateTime(sub.submitted_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tabular-nums">
                              {sub.total_score}đ ({sub.passed_count}/
                              {sub.total_count})
                            </span>
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </Panel>
            ) : null}
          </div>

          <div className="lg:col-span-7">{renderCodeSandbox()}</div>
        </div>
      )}
    </div>
  );
}
