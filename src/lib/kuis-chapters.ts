import kuisData from "@/data/kuis-data.json";

export interface EssayQuestion {
  id: string;
  number: number;
  prompt: string;
  steps: readonly string[];
  answerKey: string;
}

export interface EssayQuiz {
  id: string;
  babNumber: number;
  babTitle: string;
  title: string;
  description: string;
  accentClass: string;
  badgeClass: string;
  questions: readonly EssayQuestion[];
}

export interface QuizSubmission {
  id: string;
  quizId: string;
  studentName: string;
  answers: Record<string, string>;
  submittedAt: string;
}

export const CHAPTER_QUIZZES: readonly EssayQuiz[] = kuisData.quizzes as readonly EssayQuiz[];

export const QUIZ_SUBMISSIONS_STORAGE_KEY = "kalkulusku:kuis-uraian-submissions";

/**
 * Loads persisted student essay quiz submissions keyed by quizId.
 */
export function loadQuizSubmissions(): Record<string, QuizSubmission[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(QUIZ_SUBMISSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};

    const clean: Record<string, QuizSubmission[]> = {};
    for (const [quizId, list] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      clean[quizId] = list.filter(
        (item): item is QuizSubmission =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as QuizSubmission).id === "string" &&
          typeof (item as QuizSubmission).studentName === "string" &&
          typeof (item as QuizSubmission).submittedAt === "string" &&
          Boolean((item as QuizSubmission).answers) &&
          typeof (item as QuizSubmission).answers === "object",
      );
    }
    return clean;
  } catch {
    return {};
  }
}

/**
 * Persists essay quiz submissions to localStorage.
 */
export function saveQuizSubmissions(submissions: Record<string, QuizSubmission[]>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUIZ_SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions));
  } catch {
    // Ignore storage quota or private mode errors.
  }
}
