export type AccountRole = "guru" | "siswa";

export interface Account {
  id: string;
  email: string;
  password: string;
  name: string;
  role: AccountRole;
  className: string;
  /** Tautan ke data murid di `INITIAL_STUDENTS` untuk akun siswa. */
  studentId?: string;
}

/**
 * Akun demo MY LITUT. Login divalidasi di sisi browser dan sesi disimpan di
 * localStorage, jadi aplikasi tetap bisa dipakai tanpa server autentikasi.
 */
export const ACCOUNTS: readonly Account[] = [
  {
    id: "guru-01",
    email: "guru1@gmail.com",
    password: "myLITUT",
    name: "Litut Team",
    role: "guru",
    className: "Kelas XI IPA 1",
  },
  {
    id: "guru-02",
    email: "guru2@gmail.com",
    password: "myLITUT",
    name: "Bu Eva",
    role: "guru",
    className: "Kelas XI IPA 2",
  },
  {
    id: "siswa-01",
    email: "siswa1@gmail.com",
    password: "MYlitut",
    name: "Inne Daradista",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-01",
  },
  {
    id: "siswa-02",
    email: "siswa2@gmail.com",
    password: "MYlitut",
    name: "Radin Amizah",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-02",
  },
  {
    id: "siswa-03",
    email: "siswa3@gmail.com",
    password: "MYlitut",
    name: "Salma Ferbria",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-03",
  },
  {
    id: "siswa-04",
    email: "siswa4@gmail.com",
    password: "MYlitut",
    name: "Yulda Atmojo",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-04",
  },
  {
    id: "siswa-05",
    email: "siswa5@gmail.com",
    password: "MYlitut",
    name: "Park Arif",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-05",
  },
  {
    id: "siswa-06",
    email: "siswa6@gmail.com",
    password: "MYlitut",
    name: "Hong Rafid",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-06",
  },
  {
    id: "siswa-07",
    email: "siswa7@gmail.com",
    password: "MYlitut",
    name: "Min Yoonki",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-07",
  },
  {
    id: "siswa-08",
    email: "siswa8@gmail.com",
    password: "MYlitut",
    name: "Xiao Dejun",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-08",
  },
  {
    id: "siswa-09",
    email: "siswa9@gmail.com",
    password: "MYlitut",
    name: "Hwang Hendrari",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-09",
  },
  {
    id: "siswa-10",
    email: "siswa10@gmail.com",
    password: "MYlitut",
    name: "Selena Gowes",
    role: "siswa",
    className: "Kelas XI IPA 1",
    studentId: "murid-10",
  },
];

export const GURU_ACCOUNTS = ACCOUNTS.filter((account) => account.role === "guru");
export const SISWA_ACCOUNTS = ACCOUNTS.filter((account) => account.role === "siswa");

const SESSION_STORAGE_KEY = "kalkulusku:sesi";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Cocokkan email (tanpa beda huruf besar/kecil) dan kata sandi persis. */
export function findAccount(email: string, password: string): Account | null {
  const target = normalizeEmail(email);
  return (
    ACCOUNTS.find(
      (account) => normalizeEmail(account.email) === target && account.password === password,
    ) ?? null
  );
}

export function findAccountById(id: string): Account | null {
  return ACCOUNTS.find((account) => account.id === id) ?? null;
}

export function homePathFor(account: Account): "/" | "/siswa" {
  return account.role === "siswa" ? "/siswa" : "/";
}

/** Sesi aktif dibaca dari localStorage; aman dipanggil saat SSR (mengembalikan null). */
export function loadSession(): Account | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accountId?: unknown };
    if (typeof parsed?.accountId !== "string") return null;
    return findAccountById(parsed.accountId);
  } catch {
    return null;
  }
}

export function saveSession(account: Account) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ accountId: account.id }));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}
