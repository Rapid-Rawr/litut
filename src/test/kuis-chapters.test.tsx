import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LearningDashboard } from "@/components/learning-dashboard";
import { CHAPTER_QUIZZES } from "@/lib/kuis-chapters";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to: _to, ...props }: { children: ReactNode; to: string }) => (
    <a {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  useServerFn: () => vi.fn(),
}));

vi.mock("@/lib/learning.functions", () => ({
  getLearningData: vi.fn(),
  assignRole: vi.fn(),
}));

vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { signOut: vi.fn() },
    from: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function renderDashboard() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <LearningDashboard preview />
    </QueryClientProvider>,
  );
}

describe("Kuis menu (1 essay quiz per Bab, KaTeX, student submit, Kunci Jawaban)", () => {
  it("defines 4 Bab essay quizzes with 5 questions and answer keys each", () => {
    expect(CHAPTER_QUIZZES.map((q) => q.title)).toEqual([
      "KUIS BAB I",
      "KUIS BAB II",
      "KUIS BAB III",
      "KUIS BAB IV",
    ]);
    expect(CHAPTER_QUIZZES.map((q) => q.babNumber)).toEqual([1, 2, 3, 4]);

    for (const quiz of CHAPTER_QUIZZES) {
      expect(quiz.questions).toHaveLength(5);
      for (const question of quiz.questions) {
        expect(question.prompt.trim().length).toBeGreaterThan(0);
        expect(question.answerKey.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("lets students submit essay answers, renders KaTeX, displays Kunci Jawaban, and persists submissions", () => {
    const firstRender = renderDashboard();

    const nav = screen.getByRole("navigation");
    fireEvent.click(within(nav).getByRole("button", { name: /Kuis/i }));

    expect(
      screen.getByRole("heading", { name: /Kuis Uraian & Jadwal Kelas/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "KUIS BAB I" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "KUIS BAB II" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "KUIS BAB III" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "KUIS BAB IV" })).toBeInTheDocument();

    const openButtons = screen.getAllByRole("button", { name: /Buka Kuis/i });
    expect(openButtons).toHaveLength(4);
    fireEvent.click(openButtons[0]!);

    expect(screen.getByRole("heading", { name: "KUIS BAB I" })).toBeInTheDocument();
    expect(document.querySelectorAll(".katex").length).toBeGreaterThan(0);

    const studentSelect = screen.getByLabelText("Pilih nama murid");
    fireEvent.change(studentSelect, { target: { value: "Radin Amizah" } });

    const submitBtn = screen.getByRole("button", { name: /Submit Jawaban Kuis/i });
    expect(submitBtn).toBeDisabled();

    for (let i = 1; i <= 5; i += 1) {
      const textarea = screen.getByLabelText(`Jawaban soal ${i}`);
      fireEvent.change(textarea, { target: { value: `Jawaban uraian nomor ${i}` } });
    }

    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    expect(
      screen.getByText(/Jawaban KUIS BAB I untuk Radin Amizah berhasil dikirim\./i),
    ).toBeInTheDocument();

    // Switch to Kunci Jawaban & Rekap tab
    fireEvent.click(screen.getByRole("button", { name: /^Kunci Jawaban & Rekap \(/i }));
    expect(screen.getAllByText(/Kunci Jawaban:/i).length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText("Radin Amizah")).toBeInTheDocument();
    expect(screen.getByText("Jawaban uraian nomor 1")).toBeInTheDocument();

    // Verify persistence across reload
    firstRender.unmount();
    renderDashboard();

    const reloadedNav = screen.getByRole("navigation");
    fireEvent.click(within(reloadedNav).getByRole("button", { name: /Kuis/i }));
    expect(screen.getByText(/5 soal uraian · 1 kiriman/i)).toBeInTheDocument();
  }, 15000);
});
