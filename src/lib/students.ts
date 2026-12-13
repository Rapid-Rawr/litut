export type AttendanceStatus = "Hadir" | "Sakit" | "Izin" | "Alpha";

export const ATTENDANCE_STATUSES: readonly AttendanceStatus[] = ["Hadir", "Sakit", "Izin", "Alpha"];

export interface Student {
  id: string;
  name: string;
}

export const INITIAL_STUDENTS: readonly Student[] = [
  { id: "murid-01", name: "Inne Daradista" },
  { id: "murid-02", name: "Radin Amizah" },
  { id: "murid-03", name: "Salma Ferbria" },
  { id: "murid-04", name: "Yulda Atmojo" },
  { id: "murid-05", name: "Park Arif" },
  { id: "murid-06", name: "Hong Rafid" },
  { id: "murid-07", name: "Min Yoonki" },
  { id: "murid-08", name: "Xiao Dejun" },
  { id: "murid-09", name: "Hwang Hendrari" },
  { id: "murid-10", name: "Selena Gowes" },
];

export type AttendanceRecord = Record<string, AttendanceStatus>;

export interface AttendanceHistoryEntry {
  dateKey: string;
  records: AttendanceRecord;
}

export interface AttendanceSummary {
  total: number;
  marked: number;
  unmarked: number;
  Hadir: number;
  Sakit: number;
  Izin: number;
  Alpha: number;
}

export const ATTENDANCE_STORAGE_PREFIX = "kalkulusku:kehadiran:";

/**
 * Counts attendance statuses across the provided student list.
 */
export function summarizeAttendance(
  students: readonly Student[],
  records: AttendanceRecord,
): AttendanceSummary {
  const counts: Record<AttendanceStatus, number> = {
    Hadir: 0,
    Sakit: 0,
    Izin: 0,
    Alpha: 0,
  };

  for (const student of students) {
    const status = records[student.id];
    if (status && status in counts) {
      counts[status] += 1;
    }
  }

  const marked = counts.Hadir + counts.Sakit + counts.Izin + counts.Alpha;

  return {
    total: students.length,
    marked,
    unmarked: students.length - marked,
    ...counts,
  };
}

export interface StudentAttendanceSummary {
  marked: number;
  Hadir: number;
  Sakit: number;
  Izin: number;
  Alpha: number;
  /** Percentage of recorded meetings attended (Hadir). */
  rate: number;
}

/**
 * Counts one student's attendance across every recorded meeting.
 */
export function summarizeStudentAttendance(
  history: readonly AttendanceHistoryEntry[],
  studentId: string,
): StudentAttendanceSummary {
  const counts: Record<AttendanceStatus, number> = {
    Hadir: 0,
    Sakit: 0,
    Izin: 0,
    Alpha: 0,
  };

  for (const entry of history) {
    const status = entry.records[studentId];
    if (status && status in counts) {
      counts[status] += 1;
    }
  }

  const marked = counts.Hadir + counts.Sakit + counts.Izin + counts.Alpha;

  return {
    marked,
    ...counts,
    rate: marked > 0 ? Math.round((counts.Hadir / marked) * 100) : 0,
  };
}

/**
 * Returns local today date in YYYY-MM-DD format.
 */
export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getAttendanceStorageKey(dateKey: string): string {
  return `${ATTENDANCE_STORAGE_PREFIX}${dateKey}`;
}

function sanitizeRecords(rawValue: unknown): AttendanceRecord {
  if (!rawValue || typeof rawValue !== "object") return {};

  const clean: AttendanceRecord = {};
  for (const [id, status] of Object.entries(rawValue as Record<string, unknown>)) {
    if (typeof status === "string" && (ATTENDANCE_STATUSES as readonly string[]).includes(status)) {
      clean[id] = status as AttendanceStatus;
    }
  }
  return clean;
}

/**
 * Loads saved attendance records for a specific date from localStorage safely.
 */
export function loadAttendanceRecords(dateKey: string): AttendanceRecord {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(getAttendanceStorageKey(dateKey));
    if (!raw) return {};
    return sanitizeRecords(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

/**
 * Persists attendance records for a specific date to localStorage safely.
 */
export function saveAttendanceRecords(dateKey: string, records: AttendanceRecord): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getAttendanceStorageKey(dateKey), JSON.stringify(records));
  } catch {
    // Ignore storage quota or private mode errors.
  }
}

/**
 * Loads all persisted attendance records across dates from localStorage.
 */
export function loadAllAttendanceHistory(): Record<string, AttendanceRecord> {
  if (typeof window === "undefined") return {};
  const result: Record<string, AttendanceRecord> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(ATTENDANCE_STORAGE_PREFIX)) continue;
      const dateKey = key.slice(ATTENDANCE_STORAGE_PREFIX.length);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = sanitizeRecords(JSON.parse(raw) as unknown);
      if (Object.keys(parsed).length > 0) {
        result[dateKey] = parsed;
      }
    }
  } catch {
    // Ignore storage access errors.
  }
  return result;
}

/**
 * Builds a sorted list of attendance history entries from stored and in-memory records.
 */
export function buildAttendanceHistory(
  recordsByDate: Record<string, AttendanceRecord>,
  activeDateKey?: string,
): AttendanceHistoryEntry[] {
  const entries: AttendanceHistoryEntry[] = [];
  const seen = new Set<string>();

  for (const [dateKey, records] of Object.entries(recordsByDate)) {
    const hasMarks = Object.keys(records).length > 0;
    if (!hasMarks && dateKey !== activeDateKey) continue;
    entries.push({ dateKey, records });
    seen.add(dateKey);
  }

  if (activeDateKey && !seen.has(activeDateKey)) {
    entries.push({ dateKey: activeDateKey, records: {} });
  }

  return entries.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}
