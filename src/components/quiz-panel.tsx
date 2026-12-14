import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  KeyRound,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { ChapterMathMotif } from "@/components/cosmic-decor";
import { MathText } from "@/components/math-text";
import { Button } from "@/components/ui/button";
import { CHAPTER_QUIZZES, type EssayQuiz, type QuizSubmission } from "@/lib/kuis-chapters";
import { deadlinePassed } from "@/lib/learning-rules";
import { INITIAL_STUDENTS } from "@/lib/students";

interface QuizPanelProps {
  manage: boolean;
  currentStudentName?: string;
  deadlines: Record<string, string | null | undefined>;
  onSaveDeadline: (quizId: string, rawDatetimeLocal: string) => void;
  submissionsByQuiz: Record<string, QuizSubmission[]>;
  onSubmitQuiz: (quizId: string, studentName: string, answers: Record<string, string>) => void;
}

type QuizTabMode = "submit" | "key";

/**
 * 4-Bab essay quiz panel supporting KaTeX math, student submission, and teacher Kunci Jawaban review.
 */
export function QuizPanel({
  manage,
  currentStudentName,
  deadlines,
  onSaveDeadline,
  submissionsByQuiz,
  onSubmitQuiz,
}: QuizPanelProps) {
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
  const [tab, setTab] = useState<QuizTabMode>("submit");
  const [studentName, setStudentName] = useState(
    currentStudentName || INITIAL_STUDENTS[0]?.name || "",
  );
  const submitterName = manage ? studentName : currentStudentName || studentName;
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [submitNotice, setSubmitNotice] = useState("");

  const activeQuiz: EssayQuiz | undefined = CHAPTER_QUIZZES.find((q) => q.id === selectedQuizId);

  useEffect(() => {
    setDraftAnswers({});
    setSubmitNotice("");
  }, [selectedQuizId]);

  if (activeQuiz) {
    const deadline = deadlines[activeQuiz.id] ?? null;
    const expired = deadlinePassed(deadline, Date.now());
    const submissions = submissionsByQuiz[activeQuiz.id] ?? [];
    const allAnswered = activeQuiz.questions.every(
      (q) => (draftAnswers[q.id] ?? "").trim().length > 0,
    );

    function handleFormSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (!activeQuiz || expired || !allAnswered || !submitterName.trim()) return;
      const cleaned: Record<string, string> = {};
      for (const q of activeQuiz.questions) {
        cleaned[q.id] = (draftAnswers[q.id] ?? "").trim();
      }
      onSubmitQuiz(activeQuiz.id, submitterName.trim(), cleaned);
      setDraftAnswers({});
      setSubmitNotice(`Jawaban ${activeQuiz.title} untuk ${submitterName.trim()} berhasil dikirim.`);
    }

    return (
      <section className="formula-katex max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSelectedQuizId(null);
              setTab("submit");
            }}
          >
            <ChevronLeft />
            Kembali ke daftar kuis
          </Button>

          <span className="flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs text-muted-foreground">
            <Clock className="size-3.5 text-purple-300" />
            {deadline
              ? `${new Date(deadline).toLocaleString("id-ID")}${expired ? " (Berakhir)" : ""}`
              : "Deadline belum ditetapkan"}
          </span>
        </div>

        <div
          className={`rounded-2xl border bg-gradient-to-br p-6 shadow-card ${activeQuiz.accentClass} bg-card/90`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${activeQuiz.badgeClass}`}
            >
              Bab {activeQuiz.babNumber} · {activeQuiz.babTitle}
            </span>
            <span className="text-xs text-purple-200/90">
              {activeQuiz.questions.length} soal uraian · {submissions.length} kiriman murid
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-bold">{activeQuiz.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{activeQuiz.description}</p>
            </div>
            <ChapterMathMotif chapterNumber={activeQuiz.babNumber} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b pb-3">
          <Button
            type="button"
            variant={tab === "submit" ? "default" : "ghost"}
            onClick={() => setTab("submit")}
          >
            <FileText className="size-4" />
            Soal Uraian &amp; Submit
          </Button>
          {manage && (
            <Button
              type="button"
              variant={tab === "key" ? "default" : "ghost"}
              onClick={() => setTab("key")}
            >
              <KeyRound className="size-4" />
              Kunci Jawaban &amp; Rekap ({submissions.length})
            </Button>
          )}
        </div>

        {submitNotice && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-300" />
              {submitNotice}
            </span>
            {manage && (
              <Button type="button" size="sm" variant="outline" onClick={() => setTab("key")}>
                <Eye className="size-3.5" />
                Lihat Kunci Jawaban &amp; Rekap
              </Button>
            )}
          </div>
        )}

        {tab === "submit" ? (
          <form onSubmit={handleFormSubmit} className="space-y-5">
            {manage && (
              <div className="rounded-xl border bg-card/90 p-5 shadow-card">
                <label className="field max-w-sm">
                  Nama Murid
                  <select
                    aria-label="Pilih nama murid"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                  >
                    {INITIAL_STUDENTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 text-xs text-muted-foreground">
                  Pilih nama murid dan tuliskan penyelesaian uraian untuk setiap soal sebelum menekan
                  tombol submit.
                </p>
              </div>
            )}

            {activeQuiz.questions.map((q) => (
              <div key={q.id} className="space-y-4 rounded-xl border bg-card/90 p-6 shadow-card">
                <div className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-xs font-bold text-purple-200">
                    {q.number}
                  </span>
                  <div className="min-w-0 flex-1 leading-8 text-foreground">
                    <MathText text={q.prompt} />
                  </div>
                </div>

                <label className="field">
                  Jawaban Uraian Soal {q.number}
                  <textarea
                    rows={4}
                    aria-label={`Jawaban soal ${q.number}`}
                    value={draftAnswers[q.id] ?? ""}
                    disabled={expired}
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder={`Tuliskan langkah penyelesaian dan jawaban soal ${q.number}…`}
                  />
                </label>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card/90 p-5 shadow-card">
              <p className="text-xs text-muted-foreground">
                {expired
                  ? "Deadline kuis telah berakhir."
                  : allAnswered
                    ? "Semua soal sudah diisi dan siap dikirim."
                    : "Lengkapi seluruh 5 jawaban uraian untuk mengirim kuis."}
              </p>

              <div className="flex flex-wrap gap-2">
                {manage && (
                  <Button type="button" variant="outline" onClick={() => setTab("key")}>
                    <KeyRound className="size-4" />
                    Lihat Kunci Jawaban
                  </Button>
                )}
                <Button type="submit" disabled={expired || !allAnswered || !submitterName.trim()}>
                  <Send className="size-4" />
                  Submit Jawaban Kuis
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="space-y-4">
              {activeQuiz.questions.map((q) => (
                <div key={q.id} className="space-y-4 rounded-xl border bg-card/90 p-6 shadow-card">
                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-xs font-bold text-purple-200">
                      {q.number}
                    </span>
                    <div className="min-w-0 flex-1 leading-8 text-foreground">
                      <MathText text={q.prompt} />
                    </div>
                  </div>

                  <div className="space-y-2 border-l-2 border-purple-400/35 pl-4 text-sm leading-7 text-foreground/90">
                    <p className="text-xs font-semibold uppercase tracking-wide text-purple-300">
                      Pembahasan:
                    </p>
                    {q.steps.map((step, idx) => (
                      <div key={idx}>
                        <MathText text={step} />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                    <div>
                      <span className="font-semibold">Kunci Jawaban: </span>
                      <MathText text={q.answerKey} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border bg-card/90 p-6 shadow-card">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Users className="size-5 text-purple-300" />
                Rekap Jawaban Uraian Murid ({submissions.length})
              </h2>

              {submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada jawaban uraian yang dikirim murid untuk {activeQuiz.title}.
                </p>
              ) : (
                <div className="space-y-4">
                  {submissions.map((sub) => (
                    <details key={sub.id} className="rounded-lg border bg-background/60 p-4">
                      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                        <span>{sub.studentName}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                          Dikirim {new Date(sub.submittedAt).toLocaleString("id-ID")}
                        </span>
                      </summary>
                      <div className="mt-4 space-y-3 border-t pt-3 text-xs">
                        {activeQuiz.questions.map((q) => (
                          <div key={q.id} className="space-y-1">
                            <p className="font-semibold text-purple-200">
                              Soal {q.number} · Kunci Jawaban: <MathText text={q.answerKey} />
                            </p>
                            <p className="whitespace-pre-wrap rounded border bg-card/80 p-2.5 text-foreground/90">
                              {sub.answers[q.id] || "—"}
                            </p>
                          </div>
                        ))}
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-7">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
          Evaluasi pembelajaran · 1 Kuis per Bab
        </p>
        <h1 className="text-3xl font-bold">Kuis Uraian &amp; Jadwal Kelas</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {manage
            ? "Tersedia 4 paket kuis uraian (Bab I–IV) lengkap dengan formulir submit murid dan kunci jawaban guru."
            : "Tersedia 4 paket kuis uraian (Bab I–IV). Pilih bab, kerjakan soal, lalu kirim jawabanmu."}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {CHAPTER_QUIZZES.map((quiz) => {
          const deadline = deadlines[quiz.id] ?? null;
          const expired = deadlinePassed(deadline, Date.now());
          const count = (submissionsByQuiz[quiz.id] ?? []).length;

          return (
            <div
              key={quiz.id}
              className={`flex flex-col rounded-2xl border bg-gradient-to-br ${quiz.accentClass} bg-card/90 p-6 shadow-card transition hover:border-purple-400/60`}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${quiz.badgeClass}`}
                >
                  <Sparkles className="size-3.5" />
                  Bab {quiz.babNumber}
                </span>
                <span className="text-xs text-muted-foreground">
                  {quiz.questions.length} soal uraian · {count} kiriman
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{quiz.title}</h2>
                  <p className="mt-0.5 text-xs font-medium text-purple-200/85">{quiz.babTitle}</p>
                </div>
                <ClipboardCheck className="size-7 shrink-0 text-primary" />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {quiz.description}
              </p>

              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="size-4 text-purple-300" />
                {deadline
                  ? `${new Date(deadline).toLocaleString("id-ID")}${expired ? " (Berakhir)" : ""}`
                  : "Deadline belum ditetapkan"}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => {
                    setTab("submit");
                    setSelectedQuizId(quiz.id);
                  }}
                >
                  Buka Kuis
                  <ArrowRight />
                </Button>
                {manage && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setTab("key");
                      setSelectedQuizId(quiz.id);
                    }}
                  >
                    <KeyRound className="size-4" />
                    Kunci Jawaban
                  </Button>
                )}
              </div>

              {manage && (
                <label className="field mt-6 border-t pt-4">
                  Tetapkan deadline
                  <input
                    type="datetime-local"
                    aria-label={`Tetapkan deadline ${quiz.title}`}
                    onChange={(e) => onSaveDeadline(quiz.id, e.target.value)}
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
