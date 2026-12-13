import { quizzes } from './curriculum';
export type Role = 'siswa' | 'guru' | 'admin';
export function canManage(role: Role) { return role === 'guru' || role === 'admin'; }
export function needsReflection(role: Role) { return role === 'siswa'; }
export function gradeQuiz(id: string, answers: number[]) {
  const quiz = quizzes.find(q => q.id === id);
  if (!quiz || answers.length !== quiz.questions.length || answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= (quiz.questions[i]?.options.length ?? 0))) throw new Error('Jawab seluruh soal terlebih dahulu.');
  return { score: answers.filter((a, i) => a === quiz.questions[i]?.answer).length, total: quiz.questions.length };
}
export function deadlinePassed(deadline: string | null, now: number) { return deadline !== null && now > new Date(deadline).getTime(); }