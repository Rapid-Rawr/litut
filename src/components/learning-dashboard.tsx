import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Home,
  BookOpen,
  UserCheck,
  ClipboardCheck,
  GraduationCap,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Users,
  MessageSquare,
  Sparkles,
  AlarmClock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AttendancePanel } from "@/components/attendance-panel";
import { CalculusConstellationGraphic, CosmicBackdrop } from "@/components/cosmic-decor";
import { MateriPanel, type MateriViewMode } from "@/components/materi-panel";
import { QuizPanel } from "@/components/quiz-panel";
import { StudentAttendancePanel } from "@/components/student-attendance-panel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth-provider";
import {
  CHAPTER_QUIZZES,
  loadQuizSubmissions,
  saveQuizSubmissions,
  type QuizSubmission,
} from "@/lib/kuis-chapters";
import {
  CHAPTERS,
  type LkmResponseMap,
  type SubchapterProgressMap,
} from "@/lib/materi-chapters";
import { canManage, deadlinePassed, needsReflection, type Role } from "@/lib/learning-rules";
import {
  getLearningData,
  assignRole,
  saveAttendance,
  saveSubchapterProgress,
  saveLkmResponse,
  saveReflection,
} from "@/lib/learning.functions";
import { exportAttendanceToExcel } from "@/lib/excel-export";
import {
  INITIAL_STUDENTS,
  buildAttendanceHistory,
  getLocalDateKey,
  summarizeAttendance,
  summarizeStudentAttendance,
  type AttendanceRecord,
  type AttendanceStatus,
} from "@/lib/students";

const menus = [
  { id: "beranda", label: "Beranda", icon: Home },
  { id: "materi", label: "Materi", icon: BookOpen },
  { id: "kehadiran", label: "Kehadiran", icon: UserCheck },
  { id: "kuis", label: "Kuis", icon: ClipboardCheck },
];

const DEADLINE_STORAGE_KEY = "kalkulusku:quiz-deadlines";

const STATUS_PILL_CLASSES: Record<AttendanceStatus, string> = {
  Hadir: "border border-emerald-400/30 bg-emerald-500/20 text-emerald-300",
  Sakit: "border border-amber-400/30 bg-amber-500/20 text-amber-200",
  Izin: "border border-sky-400/30 bg-sky-500/20 text-sky-200",
  Alpha: "border border-rose-400/30 bg-rose-500/20 text-rose-200",
};

function loadLocalDeadlines(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DEADLINE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function formatDeadlineDate(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function deadlineBadge(iso: string): { label: string; className: string } {
  const target = new Date(iso);
  const diff = target.getTime() - Date.now();
  if (diff < 0) {
    return {
      label: "Terlewat",
      className: "border border-rose-400/30 bg-rose-500/20 text-rose-200",
    };
  }

  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOfDay(target) - startOfDay(new Date())) / (24 * 60 * 60 * 1000));

  if (days === 0) {
    return {
      label: "Hari ini",
      className: "border border-amber-400/30 bg-amber-500/20 text-amber-200",
    };
  }
  if (days === 1) {
    return {
      label: "Besok",
      className: "border border-amber-400/30 bg-amber-500/20 text-amber-200",
    };
  }
  return {
    label: `${days} hari lagi`,
    className:
      days <= 3
        ? "border border-sky-400/30 bg-sky-500/20 text-sky-200"
        : "border border-emerald-400/30 bg-emerald-500/20 text-emerald-300",
  };
}

export function LearningDashboard({
  preview = false,
  viewAs,
}: {
  preview?: boolean;
  viewAs?: "guru" | "siswa";
}) {
  const { user, role: authRole, profile: authProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchData = useServerFn(getLearningData);
  const changeRole = useServerFn(assignRole);
  const saveAttendanceFn = useServerFn(saveAttendance);
  const saveSubchapterProgressFn = useServerFn(saveSubchapterProgress);
  const saveLkmResponseFn = useServerFn(saveLkmResponse);
  const saveReflectionFn = useServerFn(saveReflection);

  const { data, error, isPending } = useQuery({
    queryKey: ["learning", user?.id],
    queryFn: () => fetchData(),
    enabled: !!user,
  });

  const [view, setView] = useState("beranda");
  const [open, setOpen] = useState(false);
  const [materiMode, setMateriMode] = useState<MateriViewMode>({ type: "list" });
  const [quizSubmissions, setQuizSubmissions] = useState<Record<string, QuizSubmission[]>>({});
  const [reflection, setReflection] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const students = useMemo(() => {
    if (!data) return INITIAL_STUDENTS;
    const siswaIds = new Set(data.roles.filter((r) => r.role === "siswa").map((r) => r.user_id));
    const list = data.profiles
      .filter((p) => siswaIds.has(p.id))
      .map((p) => ({ id: p.id, name: p.full_name || "Siswa" }));
    return list.length > 0 ? list : INITIAL_STUDENTS;
  }, [data]);

  const attendanceByDate = useMemo(() => {
    const map: Record<string, AttendanceRecord> = {};
    for (const row of data?.attendance ?? []) {
      if (!row.status) continue;
      (map[row.day] ??= {})[row.user_id] = row.status as AttendanceStatus;
    }
    return map;
  }, [data]);

  const completedSubchapters = useMemo<SubchapterProgressMap>(() => {
    const map: SubchapterProgressMap = {};
    for (const row of data?.activity ?? []) if (row.completed) map[row.material_id] = true;
    return map;
  }, [data]);

  const lkmResponses = useMemo<LkmResponseMap>(() => {
    const map: LkmResponseMap = {};
    for (const row of data?.lkm ?? []) map[row.material_id] = row.response;
    return map;
  }, [data]);

  const [attendanceDate, setAttendanceDate] = useState(() => getLocalDateKey());
  const [localDeadlines, setLocalDeadlines] = useState<Record<string, string>>({});

  useEffect(() => {
    setQuizSubmissions(loadQuizSubmissions());
  }, []);

  useEffect(() => {
    if (preview) {
      setLocalDeadlines(loadLocalDeadlines());
    }
  }, [preview]);

  const myId = data?.userId;
  const profile = data?.profiles.find((p) => p.id === myId);
  const role = (viewAs ?? authRole ?? "guru") as Role;
  const manage = canManage(role);
  const studentView = role === "siswa";
  const visibleMenus = menus.map((m) =>
    studentView && m.id === "kehadiran" ? { ...m, label: "Kehadiran saya" } : m,
  );
  const displayNameRaw =
    profile?.full_name ??
    authProfile?.full_name ??
    user?.user_metadata?.["full_name"] ??
    "";
  const sessionStudent = students.find(
    (s) => s.name.toLowerCase() === displayNameRaw.trim().toLowerCase(),
  );
  const myStudent = studentView
    ? (sessionStudent ?? (preview ? (INITIAL_STUDENTS[0] ?? null) : null))
    : null;
  const activity = data?.activity.filter((a) => a.user_id === myId) ?? [];

  const currentAttendance = attendanceByDate[attendanceDate] ?? {};
  const attendanceSummary = summarizeAttendance(students, currentAttendance);
  const attendanceHistory = buildAttendanceHistory(attendanceByDate, attendanceDate);
  const myAttendanceSummary = myStudent
    ? summarizeStudentAttendance(attendanceHistory, myStudent.id)
    : { marked: 0, Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0, rate: 0 };

  const totalSubchapters = CHAPTERS.reduce((sum, ch) => sum + ch.subchapters.length, 0);
  const completedSubchaptersCount = CHAPTERS.reduce(
    (sum, ch) => sum + ch.subchapters.filter((s) => completedSubchapters[s.id]).length,
    0,
  );

  const totalEssayQuestions = CHAPTER_QUIZZES.reduce((sum, q) => sum + q.questions.length, 0);

  const deadlineReminders = CHAPTER_QUIZZES.flatMap((quiz) => {
    const deadline = preview
      ? (localDeadlines[quiz.id] ?? null)
      : (data?.schedule.find((s) => s.id === quiz.id)?.deadline ?? null);
    if (!deadline || deadlinePassed(deadline, Date.now())) return [];
    return [{ quiz, deadline }];
  }).sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  const go = (id: string) => {
    setView(id);
    if (id === "materi") {
      setMateriMode({ type: "list" });
    }
    setOpen(false);
    setNotice("");
  };

  function handleSubmitChapterQuiz(
    targetQuizId: string,
    studentName: string,
    answers: Record<string, string>,
  ) {
    const newEntry: QuizSubmission = {
      id: `${targetQuizId}-${Date.now()}`,
      quizId: targetQuizId,
      studentName,
      answers,
      submittedAt: new Date().toISOString(),
    };
    const next = {
      ...quizSubmissions,
      [targetQuizId]: [newEntry, ...(quizSubmissions[targetQuizId] ?? [])],
    };
    setQuizSubmissions(next);
    saveQuizSubmissions(next);
  }

  function openChapter(chapterId: string) {
    setView("materi");
    setMateriMode({ type: "chapter", chapterId });
    setOpen(false);
    setNotice("");
  }

  function handleCompleteSubchapter(subchapterId: string) {
    void action(
      () => saveSubchapterProgressFn({ data: { materialId: subchapterId, completed: true } }),
      "Subbab ditandai selesai dipelajari.",
    );
  }

  function handleSaveLkmResponse(lkmId: string, value: string) {
    void action(
      () => saveLkmResponseFn({ data: { materialId: lkmId, response: value } }),
      "Jawaban LKM disimpan.",
    );
  }

  const refresh = () => qc.invalidateQueries({ queryKey: ["learning"] });

  async function updateAttendanceForDate(nextRecords: AttendanceRecord, toast?: string) {
    const records = Object.entries(nextRecords).map(([userId, status]) => ({ userId, status }));
    await action(
      () => saveAttendanceFn({ data: { day: attendanceDate, records } }),
      toast ?? "Kehadiran disimpan.",
    );
  }

  function handleSetStudentStatus(studentId: string, status: AttendanceStatus) {
    void updateAttendanceForDate({ ...currentAttendance, [studentId]: status });
  }

  function handleMarkAllPresent() {
    const allPresent: AttendanceRecord = {};
    for (const student of students) {
      allPresent[student.id] = "Hadir";
    }
    void updateAttendanceForDate(allPresent, "Seluruh murid ditandai Hadir.");
  }

  function handleResetAttendance() {
    void updateAttendanceForDate({}, "Data kehadiran untuk tanggal ini telah direset.");
  }

  function handleExportAttendanceExcel() {
    exportAttendanceToExcel(students, attendanceHistory);
    setNotice("Rekapan kehadiran berhasil diunduh sebagai file Excel.");
  }

  async function action(fn: () => Promise<unknown>, success: string) {
    if (preview) {
      setNotice("Sinkronisasi server belum diaktifkan pada mode lokal.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      await fn();
      await refresh();
      setNotice(success);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  function saveDeadline(targetQuizId: string, rawValue: string) {
    if (!rawValue) return;
    const iso = new Date(rawValue).toISOString();
    if (preview) {
      const next = { ...localDeadlines, [targetQuizId]: iso };
      setLocalDeadlines(next);
      try {
        window.localStorage.setItem(DEADLINE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors in private mode.
      }
      setNotice("Deadline kuis disimpan.");
      return;
    }

    void action(async () => {
      const { error: scheduleError } = await supabase
        .from("quiz_schedule")
        .upsert({ id: targetQuizId, deadline: iso, updated_at: new Date().toISOString() });
      if (scheduleError) throw scheduleError;
    }, "Deadline disimpan.");
  }

  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await signOut();
    await navigate({ to: "/login", replace: true });
  }

  async function reflectAndLogout() {
    const reflectionMessage = message.trim();
    if (!reflectionMessage) return;
    setBusy(true);
    setNotice("");
    try {
      await saveReflectionFn({ data: { message: reflectionMessage } });
      await refresh();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Gagal menyimpan refleksi.");
      setBusy(false);
      return;
    } finally {
      setBusy(false);
    }
    setReflection(false);
    setMessage("");
    await logout();
  }

  const displayName =
    displayNameRaw || (studentView ? (myStudent?.name ?? "Siswa") : "Guru Matematika");

  return (
    <div className="relative min-h-screen bg-background bg-galaxy">
      <CosmicBackdrop />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r bg-sidebar-grad backdrop-blur-md transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Link
          to={preview ? (studentView ? "/siswa" : "/") : "/beranda"}
          className="flex items-center gap-3 px-6 py-7"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-nebula text-primary-foreground shadow-card">
            <GraduationCap />
          </span>
          <div>
            <p className="font-display text-base font-bold tracking-wide">MY LITUT</p>
            <p className="text-[11px] text-purple-200/80">
              Portal {studentView ? "Siswa" : "Guru"} · Limit & Turunan
            </p>
          </div>
        </Link>

        <div className="mx-5 mb-7 rounded-xl border bg-background/70 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-purple-300">
            Kelas matematika
          </p>
          <p className="mt-1 text-sm font-semibold">
            {profile?.class_name ||
              authProfile?.class_name ||
              user?.user_metadata?.["class_name"] ||
              "Limit & Turunan"}
          </p>
        </div>

        <p className="px-6 pb-3 text-[10px] font-semibold uppercase text-muted-foreground">
          Menu {studentView ? "belajar" : "pengajaran"}
        </p>

        <nav className="space-y-2 px-4">
          {visibleMenus.map((m) => {
            const count =
              m.id === "materi"
                ? CHAPTERS.length
                : m.id === "kehadiran"
                  ? studentView
                    ? myAttendanceSummary.marked
                    : students.length
                  : m.id === "kuis"
                    ? CHAPTER_QUIZZES.length
                    : undefined;

            return (
              <Button
                key={m.id}
                variant={view === m.id ? "default" : "ghost"}
                className={`h-11 w-full justify-start ${view === m.id ? "" : "text-muted-foreground"}`}
                onClick={() => go(m.id)}
              >
                <m.icon />
                {m.label}
                {count !== undefined && <span className="ml-auto text-xs opacity-70">{count}</span>}
                {view === m.id && (
                  <ArrowRight className={count !== undefined ? "ml-2" : "ml-auto"} />
                )}
              </Button>
            );
          })}
        </nav>

        <div className="mx-5 mt-auto mb-5 space-y-4">
          <div className="rounded-xl border border-purple-400/25 bg-background/60 px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-purple-300">
              <Sparkles className="size-3" />
              Rumus Cepat
            </p>
            <div className="mt-2 space-y-1 font-mono text-[11px] text-purple-100/85">
              <p>lim x→c f(x) = L</p>
              <p>f′(x) = lim h→0 Δf/h</p>
              <p>(axⁿ)′ = n·a·xⁿ⁻¹</p>
            </div>
          </div>

          {authRole !== "siswa" && (
            <Button asChild variant="outline" className="w-full justify-start">
              <Link to={studentView ? "/" : "/siswa"}>
                {studentView ? <Users /> : <GraduationCap />}
                {studentView ? "Mode Guru" : "Mode Siswa"}
              </Link>
            </Button>
          )}

          <div className="border-t pt-4">
            {studentView ? (
              <>
                <p className="mb-2 text-xs text-muted-foreground">Kehadiran saya</p>
                <div className="mb-2 h-1.5 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${myAttendanceSummary.rate}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {myAttendanceSummary.marked > 0
                    ? `${myAttendanceSummary.Hadir} dari ${myAttendanceSummary.marked} pertemuan hadir`
                    : "Belum ada catatan kehadiran"}
                </p>
              </>
            ) : (
              <>
                <p className="mb-2 text-xs text-muted-foreground">Kehadiran hari ini</p>
                <div className="mb-2 h-1.5 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${(attendanceSummary.Hadir / students.length) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {attendanceSummary.Hadir} dari {students.length} murid hadir
                </p>
              </>
            )}
            {user && (
              <Button
                className="mt-5 w-full justify-start text-muted-foreground"
                variant="ghost"
                onClick={() => (needsReflection(role) ? setReflection(true) : void logout())}
              >
                <LogOut />
                Keluar
              </Button>
            )}
          </div>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="relative z-10 lg:ml-60">
        <header className="flex min-h-20 items-center justify-between gap-3 border-b bg-card/75 px-5 backdrop-blur-md md:px-9">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Buka menu"
              className="lg:hidden"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
            <span className="text-sm text-muted-foreground">
              Ruang {studentView ? "siswa" : "guru"} <span className="mx-2">/</span>
              <b className="font-medium text-foreground">
                {visibleMenus.find((m) => m.id === view)?.label}
              </b>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 rounded-full border border-purple-400/30 bg-background/60 px-3 py-1 font-mono text-[11px] text-purple-200 md:inline-flex">
              <Sparkles className="size-3 text-cyan-300" />
              f′(x) = lim h→0
            </span>
            {authRole !== "siswa" && (
              <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                <Link to={studentView ? "/" : "/siswa"}>
                  {studentView ? <Users /> : <GraduationCap />}
                  {studentView ? "Mode Guru" : "Mode Siswa"}
                </Link>
              </Button>
            )}
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full border border-purple-400/35 bg-secondary font-bold text-secondary-foreground">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">{displayName}</p>
                <p className="text-xs capitalize text-muted-foreground">{role}</p>
              </div>
            </div>
            {user && (
              <Button
                size="icon"
                variant="ghost"
                aria-label="Keluar"
                title="Keluar"
                onClick={() => (needsReflection(role) ? setReflection(true) : void logout())}
              >
                <LogOut />
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-8 md:px-9">
          {notice && (
            <p role="status" className="mb-4 rounded-md border bg-card p-3 text-sm">
              {notice}
            </p>
          )}

          {isPending && !preview ? (
            <p className="py-20 text-center text-muted-foreground">Memuat kelas…</p>
          ) : error ? (
            <p role="alert">{error.message}</p>
          ) : (
            <>
              {view === "beranda" && (
                <>
                  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase text-primary">
                        {studentView ? "Dashboard belajar" : "Dashboard pengajaran"}
                      </p>
                      <h1 className="text-3xl font-bold">
                        Halo,{" "}
                        {displayName.split(" ")[0] || (studentView ? "Siswa" : "Guru")}{" "}
                        <span className="text-primary">!</span>
                      </h1>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {studentView
                          ? "Lanjutkan materi limit dan turunan, lalu uji pemahamanmu lewat kuis."
                          : "Kelola kehadiran murid, materi ajar, dan jadwal kuis kelas hari ini."}
                      </p>
                    </div>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays className="size-4" />
                      {new Date().toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <div className="welcome-band bg-nebula shadow-card mb-7 flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-2xl border border-purple-300/25 p-7 text-primary-foreground">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/25 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wider">
                        <Sparkles className="size-3.5" />
                        {studentView ? "RUANG BELAJAR KALKULUS" : "RUANG MENGAJAR KALKULUS"}
                      </span>
                      <h2 className="mt-3 text-2xl font-semibold">
                        {studentView
                          ? "Belajar limit & turunan, langkah demi langkah."
                          : "Kelola kelas lebih terstruktur."}
                      </h2>
                      <p className="mt-2 text-sm text-purple-100/90">
                        {studentView
                          ? `Kamu sudah menyelesaikan ${completedSubchaptersCount} dari ${totalSubchapters} subbab. Lanjutkan belajar atau kerjakan kuis bab.`
                          : `Catat kehadiran ${students.length} murid hari ini atau buka bahan ajar limit dan turunan.`}
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          className="bg-white text-purple-900 hover:bg-purple-50"
                          onClick={() => go("materi")}
                        >
                          {studentView ? "Mulai belajar" : "Catat kehadiran"}
                          <ArrowUpRight />
                        </Button>
                        <Button
                          variant="ghost"
                          className="border border-purple-200/35 text-white hover:bg-white/10 hover:text-white"
                          onClick={() => go(studentView ? "kuis" : "materi")}
                        >
                          {studentView ? "Kerjakan kuis" : "Buka materi ajar"}
                          <ArrowRight />
                        </Button>
                      </div>
                    </div>
                    <CalculusConstellationGraphic />
                  </div>

                  <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {(studentView
                      ? [
                          {
                            label: "Materi",
                            value: `${CHAPTERS.length} Bab`,
                            icon: BookOpen,
                            sub: `${completedSubchaptersCount}/${totalSubchapters} subbab selesai`,
                            glyph: "lim",
                          },
                          {
                            label: "Subbab selesai",
                            value: `${completedSubchaptersCount}`,
                            icon: ClipboardCheck,
                            sub: `${Math.round((completedSubchaptersCount / totalSubchapters) * 100)}% dari ${totalSubchapters} subbab`,
                            glyph: "Σ",
                          },
                          {
                            label: "Kuis tersedia",
                            value: `${CHAPTER_QUIZZES.length} Bab`,
                            icon: ClipboardCheck,
                            sub: `${totalEssayQuestions} soal uraian`,
                            glyph: "f′",
                          },
                          {
                            label: "Kehadiran saya",
                            value:
                              myAttendanceSummary.marked > 0
                                ? `${myAttendanceSummary.Hadir}/${myAttendanceSummary.marked}`
                                : "—",
                            icon: UserCheck,
                            sub:
                              myAttendanceSummary.marked > 0
                                ? `${myAttendanceSummary.rate}% pertemuan hadir`
                                : "Belum ada catatan kehadiran",
                            glyph: "Δ",
                          },
                        ]
                      : [
                          {
                            label: "Total murid",
                            value: `${students.length}`,
                            icon: Users,
                            sub: "Murid terdaftar di kelas",
                            glyph: "Σ",
                          },
                          {
                            label: "Hadir hari ini",
                            value: `${attendanceSummary.Hadir}/${students.length}`,
                            icon: UserCheck,
                            sub: `${attendanceSummary.marked} dari ${students.length} sudah dicatat`,
                            glyph: "Δ",
                          },
                          {
                            label: "Materi ajar",
                            value: `${CHAPTERS.length} Bab`,
                            icon: BookOpen,
                            sub: `${completedSubchaptersCount}/${totalSubchapters} subbab selesai`,
                            glyph: "lim",
                          },
                          {
                            label: "Kuis kelas",
                            value: `${CHAPTER_QUIZZES.length} Bab`,
                            icon: ClipboardCheck,
                            sub: `${totalEssayQuestions} soal uraian`,
                            glyph: "f′",
                          },
                        ]
                    ).map((s) => (
                      <div
                        key={s.label}
                        className="relative overflow-hidden rounded-xl border border-t-purple-400/45 bg-card/90 p-5 shadow-card transition hover:border-purple-400/60"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3 bottom-1 font-mono text-4xl font-bold text-purple-300/10 select-none"
                        >
                          {s.glyph}
                        </span>
                        <div className="flex justify-between">
                          <p className="text-xs text-muted-foreground">{s.label}</p>
                          <s.icon className="size-5 text-primary" />
                        </div>
                        <p className="mt-3 text-2xl font-bold">{s.value}</p>
                        <p className="mt-2 text-[11px] text-muted-foreground">{s.sub}</p>
                      </div>
                    ))}
                  </div>

                  {studentView && (
                    <section className="mb-8 rounded-xl border border-purple-400/25 bg-card/90 p-5 shadow-card">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="flex items-center gap-2 text-lg font-bold">
                            <AlarmClock className="size-5 text-primary" />
                            Pengingat deadline kuis
                          </h2>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Jangan sampai terlewat — kumpulkan kuis sebelum waktu berakhir.
                          </p>
                        </div>
                        <Button variant="link" size="sm" onClick={() => go("kuis")}>
                          Buka kuis
                          <ArrowUpRight />
                        </Button>
                      </div>

                      {deadlineReminders.length === 0 ? (
                        <p className="rounded-lg border border-dashed bg-background/40 p-6 text-center text-sm text-muted-foreground">
                          Belum ada deadline kuis dari guru. Tetap pantau halaman Kuis, ya.
                        </p>
                      ) : (
                        <ul className="grid gap-3 sm:grid-cols-2">
                          {deadlineReminders.map(({ quiz, deadline }) => {
                            const badge = deadlineBadge(deadline);
                            return (
                              <li
                                key={quiz.id}
                                className="flex items-start justify-between gap-3 rounded-lg border bg-background/60 p-3.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-[11px] uppercase tracking-wide text-purple-300">
                                    Bab {quiz.babNumber} · {quiz.babTitle}
                                  </p>
                                  <p className="mt-1 truncate text-sm font-semibold">
                                    {quiz.title}
                                  </p>
                                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <CalendarDays className="size-3.5" />
                                    {formatDeadlineDate(deadline)}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  )}

                  <div className={`grid gap-8 ${studentView ? "" : "xl:grid-cols-2"}`}>
                    {!studentView && (
                      <section>
                        <div className="mb-4 flex items-center justify-between">
                          <h2 className="text-lg font-bold">Ringkasan kehadiran murid</h2>
                          <Button variant="link" size="sm" onClick={() => go("kehadiran")}>
                            Kelola kehadiran
                            <ArrowUpRight />
                          </Button>
                        </div>

                        <div className="divide-y rounded-lg border bg-card">
                          {students.slice(0, 5).map((student, idx) => {
                            const status = currentAttendance[student.id];
                            return (
                              <div
                                key={student.id}
                                className="flex items-center justify-between gap-4 px-5 py-3.5"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span className="text-sm font-medium">{student.name}</span>
                                </div>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                    status
                                      ? STATUS_PILL_CLASSES[status]
                                      : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {status ?? "Belum dicatat"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Menampilkan 5 dari {students.length} murid. Buka menu Kehadiran untuk
                          mencatat seluruh murid.
                        </p>
                      </section>
                    )}

                    <section>
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold">
                          {studentView ? "Bab yang bisa dipelajari" : "Bab materi ajar"}
                        </h2>
                        <Button variant="link" size="sm" onClick={() => go("materi")}>
                          {studentView ? "Buka materi" : "Semua bab"}
                          <ArrowUpRight />
                        </Button>
                      </div>
                      <div className="divide-y rounded-lg border bg-card px-5">
                        {CHAPTERS.map((ch) => {
                          const doneCount = ch.subchapters.filter(
                            (s) => completedSubchapters[s.id],
                          ).length;
                          return (
                            <div key={ch.id} className="flex items-center gap-4 py-4">
                              <span className="flex size-10 items-center justify-center rounded-md bg-background font-mono text-sm text-primary">
                                0{ch.number}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold">{ch.title}</p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {ch.subchapters.length} subbab · {doneCount}/
                                  {ch.subchapters.length} selesai · {ch.lkm.title}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Buka Bab ${ch.number}: ${ch.title}`}
                                onClick={() => openChapter(ch.id)}
                              >
                                <ArrowUpRight />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>

                  {manage && !preview && (
                    <section className="mt-10 border-t pt-6">
                      <h2 className="mb-5 flex items-center gap-2 text-xl font-bold">
                        <Users />
                        Ringkasan akun kelas
                      </h2>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b text-muted-foreground">
                              <th className="p-3">Nama</th>
                              <th>Kelas</th>
                              <th>Materi</th>
                              <th>Kuis</th>
                              <th>Presensi</th>
                              {role === "admin" && <th>Peran akun</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {data?.profiles.map((p) => (
                              <tr key={p.id} className="border-b">
                                <td className="p-3">{p.full_name || "Belum mengisi nama"}</td>
                                <td>{p.class_name || "—"}</td>
                                <td>
                                  {
                                    data.activity.filter((a) => a.user_id === p.id && a.completed)
                                      .length
                                  }
                                </td>
                                <td>{data.results.filter((a) => a.user_id === p.id).length}</td>
                                <td>
                                  {data.attendance.filter((a) => a.user_id === p.id).length} hari
                                </td>
                                {role === "admin" && (
                                  <td>
                                    <select
                                      aria-label={`Peran ${p.full_name}`}
                                      disabled={p.id === myId || busy}
                                      defaultValue=""
                                      onChange={(e) =>
                                        void action(
                                          () =>
                                            changeRole({
                                              data: {
                                                userId: p.id,
                                                role: e.target.value as Role,
                                              },
                                            }),
                                          "Peran diperbarui.",
                                        )
                                      }
                                    >
                                      <option value="" disabled>
                                        Atur peran
                                      </option>
                                      <option value="siswa">Siswa</option>
                                      <option value="guru">Guru</option>
                                      <option value="admin">Admin</option>
                                    </select>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <h3 className="mt-6 mb-3 font-semibold">Refleksi siswa</h3>
                      {data?.reflections.length ? (
                        data.reflections.map((r) => (
                          <div key={r.id} className="border-b py-3 text-sm">
                            <b>
                              {data.profiles.find((p) => p.id === r.user_id)?.full_name || "Siswa"}
                            </b>
                            <p className="mt-1 text-muted-foreground">{r.message}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">Belum ada refleksi.</p>
                      )}
                    </section>
                  )}
                </>
              )}

              {view === "materi" && (
                <MateriPanel
                  mode={materiMode}
                  onModeChange={setMateriMode}
                  completedMap={completedSubchapters}
                  onCompleteSubchapter={handleCompleteSubchapter}
                  lkmResponses={lkmResponses}
                  onSaveLkmResponse={handleSaveLkmResponse}
                />
              )}

              {view === "kehadiran" && manage && (
                <AttendancePanel
                  students={students}
                  dateKey={attendanceDate}
                  onDateChange={setAttendanceDate}
                  records={currentAttendance}
                  history={attendanceHistory}
                  onSetStatus={handleSetStudentStatus}
                  onMarkAllPresent={handleMarkAllPresent}
                  onReset={handleResetAttendance}
                  onExportExcel={handleExportAttendanceExcel}
                />
              )}

              {view === "kehadiran" && !manage && (
                <StudentAttendancePanel
                  student={myStudent}
                  history={attendanceHistory}
                  todayKey={attendanceDate}
                  todayStatus={currentAttendance[myStudent?.id ?? ""]}
                />
              )}

              {view === "kuis" && (
                <>
                  <QuizPanel
                    manage={manage}
                    currentStudentName={displayNameRaw}
                    deadlines={Object.fromEntries(
                      CHAPTER_QUIZZES.map((q) => [
                        q.id,
                        preview
                          ? (localDeadlines[q.id] ?? null)
                          : (data?.schedule.find((s) => s.id === q.id)?.deadline ?? null),
                      ]),
                    )}
                    onSaveDeadline={saveDeadline}
                    submissionsByQuiz={quizSubmissions}
                    onSubmitQuiz={handleSubmitChapterQuiz}
                  />

                  {manage && !preview && (
                    <section className="mt-8 border-t pt-6">
                      <h2 className="text-lg font-bold">Hasil kuis siswa (server)</h2>
                      {data?.results.length ? (
                        data.results.map((r) => (
                          <div key={r.id} className="flex justify-between border-b py-4 text-sm">
                            <span>
                              {data.profiles.find((p) => p.id === r.user_id)?.full_name || "Siswa"}{" "}
                              · {r.quiz_id}
                            </span>
                            <b>
                              {r.score}/{r.total}
                            </b>
                          </div>
                        ))
                      ) : (
                        <p className="mt-3 text-sm text-muted-foreground">
                          Belum ada hasil kuis siswa.
                        </p>
                      )}
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </main>

        <footer className="flex justify-between border-t px-5 py-5 text-[11px] text-muted-foreground md:px-9">
          <span>MY LITUT</span>
          <span>Portal {studentView ? "Belajar Siswa" : "Pengajaran Guru"} · Limit & Turunan</span>
        </footer>
      </div>

      <Dialog open={reflection} onOpenChange={setReflection}>
        <DialogContent>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="text-primary" />
            Refleksi sebelum keluar
          </DialogTitle>
          <DialogDescription>
            Apa yang kamu pelajari hari ini? Bagikan saran atau kritik untuk pembelajaran
            berikutnya.
          </DialogDescription>
          <label className="field">
            Saran / kritik
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan refleksimu…"
            />
          </label>
          {notice && (
            <p role="alert" className="text-sm text-destructive">
              {notice}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReflection(false)}>
              Kembali belajar
            </Button>
            <Button disabled={busy || !message.trim()} onClick={() => void reflectAndLogout()}>
              {busy ? "Menyimpan…" : "Simpan & keluar"}
              <LogOut />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
