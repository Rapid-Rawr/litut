import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LearningDashboard } from "@/components/learning-dashboard";
import { CHAPTERS, LKM_SUBMISSION_URL, getYoutubeEmbedUrl } from "@/lib/materi-chapters";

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

describe("Materi 4 Bab, Turunan Fungsi Bab 2, YouTube videos, Canva & Google Drive LKM, and Selesai persistence", () => {
  it("contains all Bab 2 content, requested YouTube videos, and LKM links", () => {
    expect(LKM_SUBMISSION_URL).toBe(
      "https://drive.google.com/drive/folders/1Z3h1ezlh7LfXl0AsCdRmGngaswGyT-YI",
    );

    expect(CHAPTERS.map((c) => c.lkm.canvaUrl)).toEqual([
      "https://canva.link/ljz3c7etncorqh8",
      "https://canva.link/dtqq1vomcdg37cn",
      "https://canva.link/9arrnw1pnfhwm6a",
      "https://canva.link/cd5afxjgg7b4pdx",
    ]);

    for (const chapter of CHAPTERS) {
      expect(chapter.lkm.submissionUrl).toBe(
        "https://drive.google.com/drive/folders/1Z3h1ezlh7LfXl0AsCdRmGngaswGyT-YI",
      );
    }

    // Bab 2 all 4 subchapters are now published
    const bab2 = CHAPTERS[1]!;
    expect(bab2.subchapters.map((s) => ({ title: s.title, status: s.status }))).toEqual([
      { title: "Menemukan Sifat Turunan Fungsi", status: "published" },
      { title: "Turunan Fungsi Aljabar", status: "published" },
      { title: "Turunan Fungsi Trigonometri", status: "published" },
      { title: "Turunan Fungsi Eksponensial", status: "published" },
    ]);

    expect(bab2.subchapters[0]?.videos[0]?.youtubeId).toBe("PUVtD4T2hlA");
    expect(getYoutubeEmbedUrl(bab2.subchapters[1]!.videos[0]!)).toBe(
      "https://www.youtube.com/embed/videoseries?list=PLovW1TU0Q47wikn5qmOfkF9WiJRQxRLn",
    );
    expect(getYoutubeEmbedUrl(bab2.subchapters[2]!.videos[0]!)).toBe(
      "https://www.youtube.com/embed/videoseries?list=PL5VDWeivbkxpXJCkVUFhJP09wloOt85O",
    );
    expect(bab2.subchapters[3]?.videos[0]?.youtubeId).toBe("zbup6kidWPo");

    // Bab 3 videos
    const bab3 = CHAPTERS[2]!;
    expect(bab3.subchapters[0]?.videos[0]?.youtubeId).toBe("QSbnajaef9Q");
    expect(bab3.subchapters[1]?.videos[0]?.youtubeId).toBe("Ue2AYkBxypI");
    expect(bab3.subchapters[2]?.videos[0]?.youtubeId).toBe("0nYPtK8qDPg");

    // Bab 4 video
    const bab4 = CHAPTERS[3]!;
    expect(bab4.subchapters[0]?.videos[0]?.youtubeId).toBe("3SlbzzBOGYU");
  });

  it("shows Pengumpulan LKM and Canva Link on Bab page, renders KaTeX & YouTube, and persists Selesai", () => {
    const firstRender = renderDashboard();

    const nav = screen.getByRole("navigation");
    fireEvent.click(within(nav).getByRole("button", { name: /Materi/i }));

    const pelajariButtons = screen.getAllByRole("button", { name: /Pelajari/i });
    expect(pelajariButtons).toHaveLength(4);

    // Bab 1 LKM links
    fireEvent.click(pelajariButtons[0]!);
    const pengumpulanLink = screen.getByRole("link", { name: /Pengumpulan LKM/i });
    expect(pengumpulanLink).toHaveAttribute(
      "href",
      "https://drive.google.com/drive/folders/1Z3h1ezlh7LfXl0AsCdRmGngaswGyT-YI",
    );
    const canvaLink = screen.getByRole("link", { name: /Canva Link/i });
    expect(canvaLink).toHaveAttribute("href", "https://canva.link/ljz3c7etncorqh8");

    // Open subbab 1a, verify KaTeX and Selesai persistence
    fireEvent.click(screen.getByText("Limit dan Kontinuitas Fungsi"));
    expect(document.querySelectorAll(".katex").length).toBeGreaterThan(0);
    expect(screen.getByTitle("Konsep Dasar Limit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Selesai$/i }));
    expect(screen.getAllByText("Selesai Dipelajari").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Kembali ke Bab 1/i }));
    expect(screen.getByText("Selesai Dipelajari")).toBeInTheDocument();
    expect(screen.getAllByText("Belum Selesai")).toHaveLength(2);

    // Reload simulation
    firstRender.unmount();
    renderDashboard();

    const reloadedNav = screen.getByRole("navigation");
    fireEvent.click(within(reloadedNav).getByRole("button", { name: /Materi/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Pelajari/i })[0]!);

    expect(screen.getByText("Selesai Dipelajari")).toBeInTheDocument();
    expect(screen.getAllByText("Belum Selesai")).toHaveLength(2);
  }, 15000);

  it("renders Bab 2 Turunan Fungsi Trigonometri and Eksponensial with KaTeX, YouTube, and Bab 2 Canva link", () => {
    renderDashboard();

    const nav = screen.getByRole("navigation");
    fireEvent.click(within(nav).getByRole("button", { name: /Materi/i }));

    fireEvent.click(screen.getAllByRole("button", { name: /Pelajari/i })[1]!);

    expect(screen.getByRole("link", { name: /Canva Link/i })).toHaveAttribute(
      "href",
      "https://canva.link/dtqq1vomcdg37cn",
    );
    expect(screen.getByRole("link", { name: /Pengumpulan LKM/i })).toHaveAttribute(
      "href",
      "https://drive.google.com/drive/folders/1Z3h1ezlh7LfXl0AsCdRmGngaswGyT-YI",
    );

    fireEvent.click(screen.getByText("Turunan Fungsi Trigonometri"));
    expect(
      screen.getByRole("heading", { name: "Turunan Fungsi Trigonometri" }),
    ).toBeInTheDocument();
    expect(document.querySelectorAll(".katex").length).toBeGreaterThan(0);
    expect(screen.getByTitle("Playlist Turunan Fungsi Trigonometri")).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/videoseries?list=PL5VDWeivbkxpXJCkVUFhJP09wloOt85O",
    );

    fireEvent.click(screen.getByRole("button", { name: /Kembali ke Bab 2/i }));
    fireEvent.click(screen.getByText("Turunan Fungsi Eksponensial"));
    expect(
      screen.getByRole("heading", { name: "Turunan Fungsi Eksponensial" }),
    ).toBeInTheDocument();
    expect(screen.getByTitle("Turunan Fungsi Eksponensial")).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/zbup6kidWPo",
    );
  }, 15000);
});
