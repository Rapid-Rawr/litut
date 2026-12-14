# MY LITUT

Portal pembelajaran **Limit & Turunan** untuk kelas matematika. Ada dua mode: **Guru** (mengelola kelas) dan **Siswa** (belajar dan mengerjakan kuis).

## Teknologi

- TanStack Start + React 19 + TypeScript
- Vite 8 + Tailwind CSS 4 + komponen shadcn/Radix UI
- TanStack Query untuk data server
- Supabase (Auth, Postgres, Row Level Security)
- Drizzle Kit hanya untuk migrasi SQL
- KaTeX untuk rumus matematika, Vitest untuk tes

## Menjalankan project

Prasyarat: [Bun](https://bun.sh) (atau Node.js + npm).

```bash
bun install
cp .env.example .env
# isi .env dengan kredensial Supabase kamu
bun run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:8080`).

Perintah lain:

```bash
bun run build     # build produksi
bun run preview   # preview hasil build
bun run lint      # eslint
bun test          # vitest
```

> `npm install` / `npm run dev` juga bisa, tapi repo ini memakai `bun.lock`.

## Konfigurasi environment

Salin `.env.example` menjadi `.env`, lalu isi:

| Variabel | Dipakai untuk |
|---|---|
| `SUPABASE_URL` | Alamat Supabase di server |
| `SUPABASE_PUBLISHABLE_KEY` | Kunci publik di server |
| `SUPABASE_SERVICE_ROLE_KEY` | Operasi admin di server (rahasia) |
| `VITE_SUPABASE_URL` | Alamat Supabase di browser |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Kunci publik di browser |

Catatan penting:

- Variabel ber-`VITE_` dibaca browser, yang tanpa `VITE_` dibaca server.
- **Jangan** memberi prefix `VITE_` pada service role key — itu akan mengirim kunci rahasia ke browser.
- `.env` sudah masuk `.gitignore`, jangan pernah di-commit.

## Akun demo

Semua akun memakai password `myLITUT` dan sudah dibuat di Supabase Auth.

| Email | Role |
|---|---|
| `guru1@gmail.com` | Guru |
| `guru2@gmail.com` | Guru |
| `siswa1@gmail.com` … `siswa10@gmail.com` | Siswa |

Tidak ada akun admin.

## Database

Skema awal ada di `drizzle/migrations/0000_learning_accounts_and_activity.sql`. Jalankan isi file tersebut di **Supabase → SQL Editor → Run** pada project Supabase baru.

Tabel yang dibuat: `profiles`, `user_roles`, `learning_activity`, `attendance`, `lkm_responses`, `quiz_schedule`, `quiz_results`, `reflections`.

Penyesuaian lanjutan (kolom `status` pada `attendance` dan policy RLS untuk guru) sudah diterapkan pada project yang dipakai. Kalau memakai project Supabase baru, query tersebut perlu dijalankan ulang.

## Fitur utama

- **Beranda**: ringkasan kelas, statistik, pengingat deadline kuis yang belum lewat
- **Materi**: 4 bab berisi teks, rumus KaTeX, video YouTube, applet GeoGebra, dan LKM
- **Kehadiran**: guru mencatat status Hadir/Sakit/Izin/Alpha dan mengekspor Excel; siswa melihat kehadirannya sendiri
- **Kuis**: kuis uraian per bab dengan deadline dari guru

Data absensi, progres materi, LKM, refleksi, dan deadline tersimpan di Supabase. Jawaban kuis uraian masih tersimpan di `localStorage` browser.

## Struktur folder

```
src/
  routes/         halaman & penjaga login (file-based routing)
  components/     tampilan, panel, dan auth provider
  lib/            logika bisnis & server functions
  data/           konten materi dan kuis (JSON)
  integrations/   klien Supabase & middleware auth
drizzle/          migrasi SQL
supabase/         konfigurasi Supabase CLI
```

## Publish

Saat deploy lewat Lovable, isi variabel environment yang sama di **Project Settings → Environment Variables**, lalu rebuild. Tanpa itu, versi publish akan memakai database lama.
