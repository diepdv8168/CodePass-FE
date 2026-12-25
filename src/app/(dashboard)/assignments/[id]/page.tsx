"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Clock,
  Cpu,
  Search,
  Users,
} from "lucide-react";
import { AssignmentCodeSandbox } from "@/components/features/assignments/assignment-code-sandbox";
import { AssignmentLeaderboardPanel } from "@/components/features/assignments/assignment-leaderboard-panel";
import { AssignmentProblemPanel } from "@/components/features/assignments/assignment-problem-panel";
import { AssignmentSettingsTab } from "@/components/features/assignments/assignment-settings-tab";
import { AssignmentTestCasesTab } from "@/components/features/assignments/assignment-testcases-tab";
import { Badge } from "@/components/ui/badge";
import { AlertBanner, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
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

  const renderProblemPanel = () => (
    <AssignmentProblemPanel assignment={assignment} />
  );

  const renderLeaderboardPanel = () => (
    <AssignmentLeaderboardPanel
      leaderboard={leaderboard}
      lbQuery={lbQuery}
      lbMaxRank={lbMaxRank}
      lbMinScore={lbMinScore}
      loading={loadingLb}
      onQueryChange={setLbQuery}
      onMaxRankChange={setLbMaxRank}
      onMinScoreChange={setLbMinScore}
      onFilter={handleFilterLeaderboard}
    />
  );

  const renderCodeSandbox = () => (
    <AssignmentCodeSandbox
      assignment={assignment}
      isStaff={isStaff}
      sourceCode={sourceCode}
      submitting={submitting}
      pollingStatus={pollingStatus}
      latestSubmission={latestSubmission}
      onSourceCodeChange={setSourceCode}
      onSubmit={handleSubmitCode}
    />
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
            <AssignmentTestCasesTab
              testCases={testCases}
              editingTcId={editingTcId}
              tcInput={tcInput}
              tcExpected={tcExpected}
              tcScore={tcScore}
              tcOrder={tcOrder}
              tcIsSample={tcIsSample}
              savingTc={savingTc}
              loadingTcDetail={loadingTcDetail}
              onInputChange={setTcInput}
              onExpectedChange={setTcExpected}
              onScoreChange={setTcScore}
              onOrderChange={setTcOrder}
              onSampleChange={setTcIsSample}
              onSave={handleSaveTestCase}
              onReset={() => resetTcForm()}
              onEdit={startEditTc}
              onDelete={handleDeleteTestCase}
            />
          ) : null}

          {staffTab === "problem" ? renderProblemPanel() : null}

          {staffTab === "leaderboard" ? renderLeaderboardPanel() : null}

          {staffTab === "sandbox" ? renderCodeSandbox() : null}

          {staffTab === "settings" ? (
            <AssignmentSettingsTab
              languages={languages}
              editTitle={editTitle}
              editDescription={editDescription}
              editLangId={editLangId}
              editMaxScore={editMaxScore}
              editTimeLimit={editTimeLimit}
              editMemoryLimit={editMemoryLimit}
              editMaxSubs={editMaxSubs}
              editStartTime={editStartTime}
              editEndTime={editEndTime}
              editStatus={editStatus}
              editPlagiarism={editPlagiarism}
              uploadingFiles={uploadingFiles}
              uploadedAttachments={uploadedAttachments}
              savingSettings={savingSettings}
              deletingAssignment={deletingAssignment}
              onTitleChange={setEditTitle}
              onDescriptionChange={setEditDescription}
              onLangIdChange={setEditLangId}
              onMaxScoreChange={setEditMaxScore}
              onTimeLimitChange={setEditTimeLimit}
              onMemoryLimitChange={setEditMemoryLimit}
              onMaxSubsChange={setEditMaxSubs}
              onStartTimeChange={setEditStartTime}
              onEndTimeChange={setEditEndTime}
              onStatusChange={setEditStatus}
              onPlagiarismChange={setEditPlagiarism}
              onUploadAttachments={(e) => void handleUploadAttachments(e)}
              onInsertAttachments={handleInsertAttachments}
              onSave={handleSaveSettings}
              onDelete={handleDeleteAssignment}
            />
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
