import { useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCheck,
  FileSpreadsheet,
  History,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ATTENDANCE_STATUSES,
  summarizeAttendance,
  type AttendanceHistoryEntry,
  type AttendanceRecord,
  type AttendanceStatus,
  type Student,
} from "@/lib/students";

const STATUS_BUTTON_CLASSES: Record<AttendanceStatus, string> = {
  Hadir: "border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-500 hover:text-white",
  Sakit: "border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400 hover:text-slate-950",
  Izin: "border-sky-400 bg-sky-500 text-slate-950 hover:bg-sky-400 hover:text-slate-950",
  Alpha: "border-rose-500 bg-rose-600 text-white hover:bg-rose-500 hover:text-white",
};

const STATUS_BADGE_CLASSES: Record<AttendanceStatus, string> = {
  Hadir: "border border-emerald-400/30 bg-emerald-500/20 text-emerald-300",
  Sakit: "border border-amber-400/30 bg-amber-500/20 text-amber-200",
  Izin: "border border-sky-400/30 bg-sky-500/20 text-sky-200",
  Alpha: "border border-rose-400/30 bg-rose-500/20 text-rose-200",
};

type FilterOption = "Semua" | "Belum dicatat" | AttendanceStatus;

interface AttendancePanelProps {
  students: readonly Student[];
  dateKey: string;
  onDateChange: (nextDate: string) => void;
  records: AttendanceRecord;
  history: readonly AttendanceHistoryEntry[];
  onSetStatus: (studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: () => void;
  onReset: () => void;
  onExportExcel: () => void;
}

/**
 * Teacher attendance view with daily roll-call controls, Export Excel button, and Riwayat Kehadiran table.
 */
export function AttendancePanel({
  students,
  dateKey,
  onDateChange,
  records,
  history,
  onSetStatus,
  onMarkAllPresent,
  onReset,
  onExportExcel,
}: AttendancePanelProps) {
  const [filter, setFilter] = useState<FilterOption>("Semua");
  const [query, setQuery] = useState("");

  const summary = summarizeAttendance(students, records);
  const normalizedQuery = query.trim().toLowerCase();

  const visibleStudents = students.filter((student) => {
    const status = records[student.id];
    const matchesQuery = !normalizedQuery || student.name.toLowerCase().includes(normalizedQuery);
    if (!matchesQuery) return false;
    if (filter === "Semua") return true;
    if (filter === "Belum dicatat") return !status;
    return status === filter;
  });

  const summaryCards: Array<{ label: string; value: number; accent?: string }> = [
    { label: "Total murid", value: summary.total },
    { label: "Hadir", value: summary.Hadir, accent: "text-emerald-300" },
    { label: "Sakit", value: summary.Sakit, accent: "text-amber-300" },
    { label: "Izin", value: summary.Izin, accent: "text-sky-300" },
    { label: "Alpha", value: summary.Alpha, accent: "text-rose-300" },
  ];

  const filterOptions: FilterOption[] = ["Semua", ...ATTENDANCE_STATUSES, "Belum dicatat"];

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            Manajemen kehadiran
          </p>
          <h1 className="text-3xl font-bold">Daftar Kehadiran Murid</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Catat keterangan kehadiran masing-masing murid untuk pertemuan kelas.
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <Button
            type="button"
            className="bg-emerald-600 text-white shadow-card hover:bg-emerald-500"
            onClick={onExportExcel}
          >
            <FileSpreadsheet className="size-4" />
            Export Excel
          </Button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CalendarDays className="size-4 text-purple-300" />
              <span>Tanggal</span>
              <span className="w-40">
                <input
                  type="date"
                  aria-label="Tanggal kehadiran"
                  value={dateKey}
                  onChange={(e) => {
                    if (e.target.value) onDateChange(e.target.value);
                  }}
                />
              </span>
            </label>
            <Button type="button" variant="outline" size="sm" onClick={onMarkAllPresent}>
              <CheckCheck className="size-4" />
              Tandai semua Hadir
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={summary.marked === 0}
              onClick={onReset}
            >
              <RotateCcw className="size-4" />
              Reset
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-xl border bg-card/90 p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold ${card.accent ?? ""}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={filter === option ? "default" : "outline"}
                onClick={() => setFilter(option)}
              >
                {option}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Cari nama murid"
              placeholder="Cari nama murid…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border bg-card/90 shadow-card">
          <div className="hidden grid-cols-[3rem_1fr_auto] items-center gap-4 border-b bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
            <span>No</span>
            <span>Nama Murid</span>
            <span>Keterangan Kehadiran</span>
          </div>

          {visibleStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
              <Users className="size-6 opacity-60" />
              <p>Tidak ada murid yang sesuai dengan filter atau pencarian.</p>
            </div>
          ) : (
            <ul className="divide-y">
              {visibleStudents.map((student) => {
                const index = students.findIndex((s) => s.id === student.id);
                const currentStatus = records[student.id];

                return (
                  <li
                    key={student.id}
                    className="flex flex-col gap-3 px-5 py-4 md:grid md:grid-cols-[3rem_1fr_auto] md:items-center md:gap-4"
                  >
                    <span className="hidden font-mono text-sm text-muted-foreground md:inline">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-purple-400/30 bg-secondary/70 text-xs font-bold text-secondary-foreground">
                          {student.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{student.name}</p>
                          <p className="text-xs text-muted-foreground md:hidden">
                            Murid #{index + 1}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          currentStatus
                            ? STATUS_BADGE_CLASSES[currentStatus]
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {currentStatus ?? "Belum dicatat"}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label={`Keterangan kehadiran ${student.name}`}
                      className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap"
                    >
                      {ATTENDANCE_STATUSES.map((status) => {
                        const active = currentStatus === status;
                        return (
                          <Button
                            key={status}
                            type="button"
                            size="sm"
                            variant={active ? "default" : "outline"}
                            aria-pressed={active}
                            className={active ? STATUS_BUTTON_CLASSES[status] : ""}
                            onClick={() => onSetStatus(student.id, status)}
                          >
                            {active && <Check className="size-3.5" />}
                            {status}
                          </Button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {summary.marked} dari {summary.total} murid sudah dicatat untuk tanggal{" "}
          {new Date(`${dateKey}T00:00:00`).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          . Perubahan tersimpan otomatis di browser.
        </p>
      </div>

      <section className="rounded-xl border bg-card/90 p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <History className="size-5 text-purple-300" />
              Riwayat Kehadiran
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Rekap status kehadiran seluruh murid (Siswa 1 hingga Siswa 10) per tanggal pertemuan.
            </p>
          </div>
          <span className="rounded-full border border-purple-400/25 bg-muted/60 px-3 py-1 text-xs text-purple-200">
            {history.length} pertemuan tercatat
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead>
              <tr className="border-b bg-muted/50 text-muted-foreground">
                <th className="px-3 py-3 font-semibold">No</th>
                <th className="whitespace-nowrap px-3 py-3 font-semibold">Tanggal</th>
                {students.map((student, idx) => (
                  <th key={student.id} className="whitespace-nowrap px-3 py-3 font-semibold">
                    <span className="block text-[10px] uppercase tracking-wide text-purple-300">
                      Siswa {idx + 1}
                    </span>
                    <span className="text-foreground">{student.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {history.map((entry, rowIndex) => (
                <tr key={entry.dateKey} className="hover:bg-muted/25">
                  <td className="px-3 py-3 font-mono text-muted-foreground">{rowIndex + 1}</td>
                  <td className="whitespace-nowrap px-3 py-3 font-medium">
                    {new Date(`${entry.dateKey}T00:00:00`).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  {students.map((student) => {
                    const status = entry.records[student.id];
                    return (
                      <td key={student.id} className="px-3 py-3">
                        {status ? (
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[status]}`}
                          >
                            {status}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
