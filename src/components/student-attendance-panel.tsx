import { CalendarDays, History, UserCheck } from "lucide-react";
import {
  summarizeStudentAttendance,
  type AttendanceHistoryEntry,
  type AttendanceStatus,
  type Student,
} from "@/lib/students";

const STATUS_BADGE_CLASSES: Record<AttendanceStatus, string> = {
  Hadir: "border border-emerald-400/30 bg-emerald-500/20 text-emerald-300",
  Sakit: "border border-amber-400/30 bg-amber-500/20 text-amber-200",
  Izin: "border border-sky-400/30 bg-sky-500/20 text-sky-200",
  Alpha: "border border-rose-400/30 bg-rose-500/20 text-rose-200",
};

interface StudentAttendancePanelProps {
  student: Student | null;
  history: readonly AttendanceHistoryEntry[];
  todayKey: string;
  todayStatus?: AttendanceStatus | undefined;
}

function formatDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Read-only attendance recap for one student. No editing controls are exposed.
 */
export function StudentAttendancePanel({
  student,
  history,
  todayKey,
  todayStatus,
}: StudentAttendancePanelProps) {
  if (!student) {
    return (
      <section className="space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            Kehadiran saya
          </p>
          <h1 className="text-3xl font-bold">Rekap Kehadiran</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Lihat kehadiranmu di setiap pertemuan. Data ini hanya bisa dilihat, tidak bisa diubah.
          </p>
        </div>
        <div className="rounded-xl border bg-card/90 p-6 text-sm text-muted-foreground shadow-card">
          Data kehadiran belum tertaut ke akun ini. Hubungi guru untuk menautkan nama akun dengan
          daftar murid kelas.
        </div>
      </section>
    );
  }

  const summary = summarizeStudentAttendance(history, student.id);
  const entries = history
    .map((entry) => ({ dateKey: entry.dateKey, status: entry.records[student.id] }))
    .filter((entry): entry is { dateKey: string; status: AttendanceStatus } =>
      Boolean(entry.status),
    )
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const cards: Array<{ label: string; value: string; accent?: string; sub: string }> = [
    {
      label: "Hadir",
      value: `${summary.Hadir}`,
      accent: "text-emerald-300",
      sub: "pertemuan",
    },
    { label: "Sakit", value: `${summary.Sakit}`, accent: "text-amber-300", sub: "pertemuan" },
    { label: "Izin", value: `${summary.Izin}`, accent: "text-sky-300", sub: "pertemuan" },
    { label: "Alpha", value: `${summary.Alpha}`, accent: "text-rose-300", sub: "pertemuan" },
    {
      label: "Persentase hadir",
      value: `${summary.rate}%`,
      sub: `dari ${summary.marked} pertemuan tercatat`,
    },
  ];

  return (
    <section className="space-y-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
          Kehadiran saya
        </p>
        <h1 className="text-3xl font-bold">Rekap Kehadiran {student.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Kamu hanya dapat melihat kehadiranmu sendiri. Data ini tidak bisa diubah dari akun siswa.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-purple-400/25 bg-card/90 p-5 shadow-card">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-nebula text-primary-foreground">
            <UserCheck />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">Kehadiran hari ini</p>
            <p className="mt-2">
              <span
                className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${
                  todayStatus ? STATUS_BADGE_CLASSES[todayStatus] : "bg-muted text-muted-foreground"
                }`}
              >
                {todayStatus ?? "Belum dicatat"}
              </span>
            </p>
          </div>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="size-4 text-purple-300" />
          {formatDate(todayKey)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border bg-card/90 p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold ${card.accent ?? ""}`}>
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{card.sub}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border bg-card/90 p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <History className="size-5 text-purple-300" />
              Riwayat Kehadiran Saya
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Daftar pertemuan yang sudah dicatat oleh guru.
            </p>
          </div>
          <span className="rounded-full border border-purple-400/25 bg-muted/60 px-3 py-1 text-xs text-purple-200">
            {entries.length} pertemuan tercatat
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Belum ada catatan kehadiran untukmu. Kehadiran akan muncul setelah guru mengisi daftar
            kelas.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">No</th>
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {entries.map((entry, index) => (
                  <tr key={entry.dateKey} className="hover:bg-muted/25">
                    <td className="px-4 py-3 font-mono text-muted-foreground">{index + 1}</td>
                    <td className="px-4 py-3 font-medium">{formatDate(entry.dateKey)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[entry.status]}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
