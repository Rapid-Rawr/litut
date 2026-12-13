import { createFileRoute, redirect } from "@tanstack/react-router";
import { LearningDashboard } from "@/components/learning-dashboard";
import { loadSession } from "@/lib/accounts";

export const Route = createFileRoute("/_authenticated/beranda")({
  beforeLoad: () => {
    const session = loadSession();
    if (session?.role === "siswa") throw redirect({ to: "/siswa", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Beranda Guru — MY LITUT" },
      {
        name: "description",
        content: "Materi ajar, kehadiran murid, jadwal kuis, dan rekap kelas kalkulus.",
      },
      { property: "og:title", content: "Beranda Guru MY LITUT" },
      { property: "og:description", content: "Dashboard pengajaran limit dan turunan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <LearningDashboard preview />,
});
