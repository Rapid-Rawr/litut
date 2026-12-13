import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LearningDashboard } from "@/components/learning-dashboard";
import { buildAttendanceWorkbookBytes } from "@/lib/excel-export";
import { INITIAL_STUDENTS, summarizeAttendance, summarizeStudentAttendance } from "@/lib/students";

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

function renderDashboard(viewAs: "guru" | "siswa" = "guru") {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <LearningDashboard preview viewAs={viewAs} />
    </QueryClientProvider>,
  );
}

describe("Attendance and teacher dashboard", () => {
  it("contains the 10 expected students in order", () => {
    expect(INITIAL_STUDENTS.map((s) => s.name)).toEqual([
      "Inne Daradista",
      "Radin Amizah",
      "Salma Ferbria",
      "Yulda Atmojo",
      "Park Arif",
      "Hong Rafid",
      "Min Yoonki",
      "Xiao Dejun",
      "Hwang Hendrari",
      "Selena Gowes",
    ]);
  });

  it("summarizes Hadir, Sakit, Izin, Alpha, and unmarked counts", () => {
    const summary = summarizeAttendance(INITIAL_STUDENTS, {
      "murid-01": "Hadir",
      "murid-02": "Sakit",
      "murid-03": "Izin",
      "murid-04": "Alpha",
    });

    expect(summary).toEqual({
      total: 10,
      marked: 4,
      unmarked: 6,
      Hadir: 1,
      Sakit: 1,
      Izin: 1,
      Alpha: 1,
    });
  });

  it("replaces LKM with Kehadiran, updates Riwayat Kehadiran table, and exports Excel", () => {
    const createObjectUrlSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-excel");
    const revokeObjectUrlSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderDashboard();

    expect(screen.getAllByText("MY LITUT").length).toBeGreaterThan(0);

    const nav = screen.getByRole("navigation");
    expect(within(nav).queryByRole("button", { name: /LKM/i })).not.toBeInTheDocument();
    const attendanceNavBtn = within(nav).getByRole("button", { name: /Kehadiran/i });
    expect(attendanceNavBtn).toBeInTheDocument();

    fireEvent.click(attendanceNavBtn);

    expect(screen.getByRole("heading", { name: /Daftar Kehadiran Murid/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Riwayat Kehadiran/i })).toBeInTheDocument();

    const historyTable = screen.getByRole("table");
    expect(within(historyTable).getByText("No")).toBeInTheDocument();
    expect(within(historyTable).getByText("Tanggal")).toBeInTheDocument();

    INITIAL_STUDENTS.forEach((student, idx) => {
      expect(screen.getAllByText(student.name).length).toBeGreaterThanOrEqual(2);
      expect(within(historyTable).getByText(`Siswa ${idx + 1}`)).toBeInTheDocument();
      const group = screen.getByRole("group", {
        name: `Keterangan kehadiran ${student.name}`,
      });
      for (const status of ["Hadir", "Sakit", "Izin", "Alpha"]) {
        expect(within(group).getByRole("button", { name: status })).toBeInTheDocument();
      }
    });

    const inneGroup = screen.getByRole("group", {
      name: "Keterangan kehadiran Inne Daradista",
    });
    const inneHadir = within(inneGroup).getByRole("button", { name: "Hadir" });
    fireEvent.click(inneHadir);
    expect(inneHadir).toHaveAttribute("aria-pressed", "true");

    const radinGroup = screen.getByRole("group", {
      name: "Keterangan kehadiran Radin Amizah",
    });
    const radinSakit = within(radinGroup).getByRole("button", { name: "Sakit" });
    fireEvent.click(radinSakit);
    expect(radinSakit).toHaveAttribute("aria-pressed", "true");

    expect(within(historyTable).getByText("Hadir")).toBeInTheDocument();
    expect(within(historyTable).getByText("Sakit")).toBeInTheDocument();

    const exportBtn = screen.getByRole("button", { name: /Export Excel/i });
    fireEvent.click(exportBtn);

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toBeDefined();
  }, 15000);

  it("summarizes a single student's attendance across meetings", () => {
    const summary = summarizeStudentAttendance(
      [
        { dateKey: "2026-12-01", records: { "murid-01": "Hadir", "murid-02": "Sakit" } },
        { dateKey: "2026-12-02", records: { "murid-01": "Sakit" } },
        { dateKey: "2026-12-03", records: { "murid-01": "Alpha" } },
      ],
      "murid-01",
    );

    expect(summary).toEqual({
      marked: 3,
      Hadir: 1,
      Sakit: 1,
      Izin: 0,
      Alpha: 1,
      rate: 33,
    });
  });

  it("shows a read-only attendance recap in the student view", async () => {
    window.localStorage.setItem(
      "kalkulusku:kehadiran:2026-12-10",
      JSON.stringify({ "murid-01": "Hadir", "murid-02": "Sakit" }),
    );

    renderDashboard("siswa");

    const nav = screen.getByRole("navigation");
    fireEvent.click(within(nav).getByRole("button", { name: /Kehadiran saya/i }));

    expect(
      await screen.findByRole("heading", { name: /Rekap Kehadiran Inne Daradista/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Export Excel/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tandai semua Hadir/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Radin Amizah")).not.toBeInTheDocument();
    expect(screen.getByText("Riwayat Kehadiran Saya")).toBeInTheDocument();
  });

  it("builds a valid .xlsx workbook containing all recorded attendance dates and students", () => {
    const bytes = buildAttendanceWorkbookBytes(INITIAL_STUDENTS, [
      {
        dateKey: "2026-12-10",
        records: { "murid-01": "Hadir", "murid-02": "Izin" },
      },
      {
        dateKey: "2026-12-11",
        records: { "murid-01": "Sakit", "murid-10": "Alpha" },
      },
    ]);

    // ZIP local file header signature: PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain("xl/worksheets/sheet1.xml");
    expect(decoded).toContain("Inne Daradista");
    expect(decoded).toContain("Selena Gowes");
    expect(decoded).toContain("2026-12-10");
    expect(decoded).toContain("2026-12-11");
    expect(decoded).toContain("Hadir");
    expect(decoded).toContain("Sakit");
    expect(decoded).toContain("Izin");
    expect(decoded).toContain("Alpha");
  });
});
