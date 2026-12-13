import { createFileRoute, redirect } from "@tanstack/react-router";
import { LearningDashboard } from "@/components/learning-dashboard";
import { loadSession } from "@/lib/accounts";

export const Route = createFileRoute("/siswa")({
  ssr: false,
  beforeLoad: () => {
    if (!loadSession()) throw redirect({ to: "/login", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Beranda Siswa — MY LITUT" },
      {
        name: "description",
        content: "Materi, video, GeoGebra, dan kuis limit dan turunan untuk siswa.",
      },
      { property: "og:title", content: "Beranda Siswa MY LITUT" },
      { property: "og:description", content: "Dashboard belajar limit dan turunan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <LearningDashboard preview viewAs="siswa" />,
});
