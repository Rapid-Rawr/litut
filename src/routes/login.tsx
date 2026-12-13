import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, BookOpen, Eye, EyeOff, GraduationCap, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CosmicBackdrop } from "@/components/cosmic-decor";
import { useAuth } from "@/components/auth-provider";
import { findAccount, homePathFor, loadSession } from "@/lib/accounts";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: () => {
    const session = loadSession();
    if (session) {
      throw redirect({ to: homePathFor(session), replace: true });
    }
  },
  head: () => ({
    meta: [
      { title: "Masuk — MY LITUT" },
      {
        name: "description",
        content:
          "Masuk ke aplikasi pembelajaran limit dan turunan MY LITUT sebagai guru atau siswa.",
      },
      { property: "og:title", content: "Masuk MY LITUT" },
      { property: "og:description", content: "Akun pembelajaran limit dan turunan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const result = signIn(email, password);
    if (!result.ok) {
      setError(result.error ?? "Tidak dapat masuk.");
      setBusy(false);
      return;
    }
    const account = findAccount(email, password);
    void navigate({ to: account ? homePathFor(account) : "/", replace: true });
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background bg-galaxy px-4 py-10">
      <CosmicBackdrop />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-7 flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-xl bg-nebula text-primary-foreground shadow-card">
            <GraduationCap />
          </span>
          <div>
            <p className="font-display text-lg font-bold tracking-wide">MY LITUT</p>
            <p className="text-xs text-purple-200/80">Limit &amp; Turunan Interaktif</p>
          </div>
        </div>

        <section className="rounded-2xl border bg-card/90 p-7 shadow-card">
          <div className="mb-6">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-purple-300">
              <BookOpen className="size-3.5" />
              Portal belajar
            </p>
            <h1 className="mt-2 text-2xl font-bold">Masuk ke aplikasi</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Gunakan akun guru atau siswa yang diberikan oleh pengajar.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="field">
              Akun (email)
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="nama@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field">
              Kata sandi
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Kata sandi akun"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1"
                  aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  title={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Memproses…" : "Masuk"}
              <ArrowRight />
            </Button>
          </form>

          <p className="mt-5 flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <LogIn className="mt-0.5 size-3.5 shrink-0 text-purple-300" />
            <span>
              Sesi login disimpan di perangkat ini. Tekan <b>Keluar</b> di dalam aplikasi untuk
              mengakhiri sesi.
            </span>
          </p>
        </section>
      </div>
    </main>
  );
}
